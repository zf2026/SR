// ==UserScript==
// @name         YouTube 优化大师
// @namespace    https://t.me/CMLiussss
// @version      0.11.6
// @description  网络层响应改写剥离视频广告 + 反广告拦截检测（对齐 uBlock Origin 现行策略）。含画质/倒赞/年龄等功能。0.11.0:修复插层点击漏记交互导致的播放黑屏无法自愈。0.11.1:ERROR 且无流的硬不可播不再盲目救援，改为放出 YouTube 真实错误提示。0.11.2:补三类沉默黑屏缺口（墙文案不匹配按结构证据解封、ERROR 无流不再翻状态抹错误数据、活对象翻转保留原始错误并解除布局封锁）+ 认出「起播即被掐」节流形态（OK+有流但 readyState 恒 0）并升级重拉策略（pause+load 重建管线、8 次/12s 间隔、用尽后诚实提示+自动刷新）。0.11.3:补「管线空载」起播卡死形态（state 1/3+networkState 0/2+无 src，SPA 导航后可复现）检测与重拉（pause+load 重建管线，state=5 仍交救援状态机的假 cued 修正兜底），nsdiag 诊断通道改用 sessionStorage 在整页刷新后保持开启。0.11.4:修复后台/受控标签页动作层零执行——主巡检改由 Web Worker 心跳驱动（Worker 定时器不受页面可见性节流，CSP 拦截时回退主线程链），新增巡检心跳/主巡检次数/自愈巡检次数诊断位分离检测与动作，后台「管线空载」放行救援计时（正常后台缓冲仍不救援）。0.11.5:「网络广告剥离」「页面广告清理」合并为单一「广告过滤」总开关（历史配置任一曾开启即继承开启），页面级广告位 CSS 隐藏改为受该开关门控（html[data-ns-ad-on] 属性开关），修复旧版「开关已关、CSS 仍在隐藏」的名实不符，统计计数与面板同步合并。0.11.6:面板策略显示名统一六字对齐，「广告过滤」显示为「广告双层过滤」（仅显示名，存储键与统计不变，升级不丢计数）
// @author       CMLiussss
// @icon         https://raw.cmliussss.net/favicon.ico
// @match        https://www.youtube.com/*
// @match        https://m.youtube.com/*
// @run-at       document-start
// @grant        none
// @license      MIT
// @noframes
// @updateURL    https://raw.cmliussss.net/js/YouTube_Master.js
// @downloadURL  https://raw.cmliussss.net/js/YouTube_Master.js
// ==/UserScript==

(function () {
    'use strict';

    // ===== 顶层兜底（0.8.3） =====
    // 为什么需要这一层：实机上出现过「信标出来了、但 初始化() 一次都没跑」的现象——
    // 说明 IIFE 顶层（信标之后、等待并启动() 之前）抛了未捕获异常，后面所有代码连注册都没做到，
    // 面板/倒赞/观察器自然全都不存在。这里把顶层异常捞出来写进信标，并原样 rethrow 保住控制台堆栈。
    //
    // 顶层信标更新 这个中间变量的用途：更新信标 是 try 块内的块级函数声明（严格模式下函数声明不
    // 跨块可见），catch 块属于另一个块作用域，直接引用会 ReferenceError。所以信标一建好就登记到这里。
    let 顶层信标更新 = null;

    // 顶层某一段抛错后，catch 里仍然要把 初始化() 拉起来：脚本最怕的不是某一段失败，
    // 而是「整份脚本静默停摆」。函数声明在 try 块顶部就已提升，进入 try 时先登记引用。
    let 顶层启动 = null;

    try {
        try { 顶层启动 = 等待并启动; } catch (e) { }

        // ===== 调试日志（带颜色前缀，方便在 F12 Console 里一眼识别） =====
        const 日志标签 = '%c[YT优化大师]';
        const 样式信息 = 'color:#339af0;font-weight:bold;';
        const 样式成功 = 'color:#51cf66;font-weight:bold;';
        const 样式警告 = 'color:#ffa94d;font-weight:bold;';
        const 样式错误 = 'color:#ff6b6b;font-weight:bold;';
        let 调试模式启用 = false;
        function logInfo() { if (!调试模式启用) return; console.log(日志标签, 样式信息, ...arguments); }
        function logOk() { console.log(日志标签, 样式成功, ...arguments); }
        function logWarn() { console.warn(日志标签, 样式警告, ...arguments); }
        function logError() { console.error(日志标签, 样式错误, ...arguments); }

        logOk('v0.11.6 脚本已注入 →', location.href);

        // ===== 错误屏静默（解决「页面刚加载时闪一下『出了点问题』」）=====
        // 为什么要抢在 document-start 打标记：播放器初始化时会先用**它自己那份** playerResponse 渲染一次，
        // 而那份在极短时间内还是 ERROR（我们的解封发生在这之后），于是错误屏会闪一下再被隐藏。
        // 这里从一开始就把「错误屏容器」设为 visibility:hidden，等确认是真实错误（无流 + 非广告拦截）
        // 再把标记撤掉——宁可晚 6 秒显示真错误，也不要让用户以为脚本把页面搞坏了。
        const 页面起始时间 = Date.now();
        try { document.documentElement.setAttribute('data-ns-quiet', '1'); } catch (e) { }

        // 页面层广告隐藏总闸（html[data-ns-ad-on]）：与网络层钩子同样的「默认开」策略。
        // document-start 就按存档同步取值，避免首屏「广告先显示、初始化后才被隐藏」的闪现；
        // 读不到存档（首次安装/升级首访）时乐观开启，与下方 网络剥离启用 的默认值保持一致。
        // 真实开关状态随后由 加载选项() → 同步广告过滤状态() 统一校正（关闭时摘除属性）。
        try {
            const 启动存档 = JSON.parse(localStorage.getItem('nextshield_adb_options_v4') || 'null');
            if (!启动存档 || 启动存档.广告过滤 !== false) {
                document.documentElement.setAttribute('data-ns-ad-on', '1');
            }
        } catch (e) {
            try { document.documentElement.setAttribute('data-ns-ad-on', '1'); } catch (e2) { }
        }

        // ===== 启动信标（诊断通道，默认对用户完全不可见） =====
        // 解决什么问题：实机上「脚本装了但界面没出现」是最难查的一类故障——控制台可能被 CSP 报错刷掉，
        // 用户也不一定会开控制台。角落里放一个纯文本小标签，就能自证「脚本到底跑到哪一步、卡在哪一步」。
        // 为什么只用 createElement + textContent：信标最需要生效的场景恰恰就是 innerHTML 被 CSP 拦掉的时候，
        // 此时任何依赖 Trusted Types 的渲染方式都会一起失效，只有纯文本 DOM 操作仍然可靠。
        // 显示策略（默认不打扰）：URL 带 nsdebug 时始终显示；否则平时隐藏，只在初始化出错时强制显示。
        const 信标调试开启 = /nsdebug/i.test(location.search || '') || /nsdebug/i.test(location.hash || '');
        const 信标正常色 = '#8ce99a';
        const 信标警告色 = '#ffa94d';
        let 信标节点 = null;
        let 信标已挂载 = false;
        try {
            信标节点 = document.createElement('div');
            信标节点.id = 'nextshield-beacon';
            信标节点.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:2147483647;' +
                'font-size:12px;padding:2px 6px;border-radius:4px;background:rgba(0,0,0,.6);' +
                'color:' + 信标正常色 + ';pointer-events:none;';
            信标节点.textContent = '🛡️ 启动中';
            信标节点.style.display = 信标调试开启 ? 'block' : 'none';
        } catch (e) {
            信标节点 = null; // 信标只是诊断手段，建不出来就当没有，绝不影响主流程
        }

        function 挂载信标() {
            if (!信标节点 || 信标已挂载) return;
            try {
                const 挂载点 = document.body || document.documentElement;
                if (!挂载点) return;
                挂载点.appendChild(信标节点);
                信标已挂载 = true;
            } catch (e) { }
        }

        function 更新信标(文本, 是否警告) {
            if (!信标节点) return;
            try {
                信标节点.textContent = 文本;
                信标节点.style.color = 是否警告 ? 信标警告色 : 信标正常色;
                // 警告态强制可见；正常态回到「只有 nsdebug 才显示」的默认规则
                信标节点.style.display = (是否警告 || 信标调试开启) ? 'block' : 'none';
                挂载信标();
            } catch (e) { }
        }

        // 顶层里程碑打点：只在 nsdebug 下生效，用来一眼看出顶层代码跑到哪一块就断了。
        // 内部整体 try/catch——打点本身绝不能成为新的异常源（这正是要排查的问题类型）。
        function 信标里程碑(文本) {
            if (!信标调试开启) return;
            try { 更新信标('🛡️ ' + 文本, false); } catch (e) { }
        }

        挂载信标(); // document-start 阶段 body 可能还没有，挂到 documentElement 上先占位
        顶层信标更新 = 更新信标; // 登记给顶层 catch 用（越早越好，catch 才能写到信标）
        信标里程碑('① 信标就绪');

        // ===== Trusted Types 兼容 =====
        // YouTube 启用了 CSP「require-trusted-types-for 'script'」，innerHTML 必须是 TrustedHTML。
        // 更麻烦的是它还可能同时下发 `trusted-types` 策略名白名单：不在白名单里的名字
        // 会在 createPolicy 阶段就直接抛错（不是等到赋值时才拦），所以策略名必须逐个试。
        let 创建HTML = (s) => s; // 兜底：拿不到 policy 就透传字符串（此时赋值会抛错，由 设置HTML 降级）
        let TrustedTypes策略名 = null;
        if (window.trustedTypes && typeof window.trustedTypes.createPolicy === 'function') {
            // 顺序有讲究：自有名字优先；被白名单挡掉就再试几个 YouTube 生态里常见的通用名
            const 候选策略名 = ['nextshield-adb', 'default', 'yt', 'nsadb'];
            for (const 名称 of 候选策略名) {
                try {
                    const policy = window.trustedTypes.createPolicy(名称, { createHTML: (s) => s });
                    创建HTML = (s) => policy.createHTML(s);
                    TrustedTypes策略名 = 名称;
                    logOk('Trusted Types policy「' + 名称 + '」已创建');
                    break;
                } catch (e) {
                    // 这个名字被拒绝，继续试下一个；全部失败时在循环外统一提示一次
                }
            }
            if (!TrustedTypes策略名) {
                logWarn('所有 Trusted Types 策略名都被 CSP 白名单拒绝，HTML 渲染将降级为纯文本');
            }
        }

        // 统一的 HTML 写入入口。
        // 为什么需要它：CSP 白名单把策略名全挡掉时 innerHTML 赋值会抛 TypeError，
        // 而面板内部所有 UI 都靠一次 innerHTML 生成——一旦抛错，整个面板就建不出来，
        // 连带后面的观察器/定时器全都不执行。这里做一次降级：写不了 HTML 就写纯文本，
        // 至少保证面板与通知在页面上仍然可见、可用。
        let 已提示HTML降级 = false;
        function 设置HTML(节点, html字符串, 降级文本) {
            if (!节点) return false;
            try {
                节点.innerHTML = 创建HTML(html字符串);
                return true;
            } catch (e) {
                节点.textContent = (typeof 降级文本 === 'string') ? 降级文本 : '';
                if (!已提示HTML降级) {
                    已提示HTML降级 = true; // 只提示一次，避免每重建一次面板就刷一条日志
                    logWarn('innerHTML 被 CSP 拦截，已降级为 textContent（界面功能受限）:', e && e.message);
                }
                return false;
            }
        }

        信标里程碑('② TrustedTypes');

        // ===== 网络层广告剥离（反广告拦截检测的核心机制） =====
        // 为什么必须做在网络层：只要播放器拿到 adPlacements / adSlots 这类「广告编排字段」，它就会去
        // 请求广告并播放；而任何「帮它跳过广告」的 DOM 干预（隐藏跳过按钮、移走播放器内的广告容器、
        // 强改音量）都会被 YouTube 的反广告拦截探针读到，于是弹出「广告拦截器违反服务条款」并阻断播放。
        // 正确做法是让播放器「根本不知道有广告」：在响应体交给播放器之前把广告编排字段删掉。
        // 广告请求因此根本不会发出，播放器里也不会出现广告节点，探针无从检测。
        // （思路参考 uBlock Origin 社区「响应体清洗」方案，代码为完全独立实现。）
        //
        // 安装时机：必须在 IIFE 一开始就装钩子（@run-at document-start），不能等 初始化()——
        // 那时第一个 player 响应早被播放器吃完了，再挂钩子没有任何意义。
        let 网络剥离启用 = true;  // 由 加载选项() 依据 选项.广告过滤 赋值，避免 TDZ
        let 网络剥离计数 = 0;     // 本次会话累计剥离的广告字段数
        let 网络拦截回调 = null;  // 面板建好后才注册；钩子里不能直接调 记录拦截（此时面板还不存在）

        // 命中数上报：钩子跑在 YouTube 的请求链路上，任何异常都不能抛出去
        function 上报网络命中(命中数) {
            if (!(命中数 > 0)) return;
            网络剥离计数 += 命中数;
            logInfo('网络层剥离广告字段 +' + 命中数 + '（累计 ' + 网络剥离计数 + '）');
            if (网络拦截回调) {
                try { 网络拦截回调(命中数); } catch (e) { logWarn('网络拦截回调异常:', e); }
            }
        }

        function 设置网络拦截回调(fn) {
            网络拦截回调 = (typeof fn === 'function') ? fn : null;
        }

        // ---- 广告编排字段：改名，不删键 ----
        // 0.8.x 用 delete 直接删键，这是被检测的隐患之一：
        //   ① 删键会改变响应体的键数量与字节长度，服务端若在 biscotti 上报里比对响应体量，
        //      一眼就能看出「这条 player 响应被动过」；
        //   ② 播放器内部仍有 `'adPlacements' in resp` 这类存在性判断，改名与删键对它等价，
        //      但对「结构完整性」类校验完全不等价。
        // 改用原地改名（与 uBlock Origin 现行 filters.txt 同款取舍）：`"adPlacements"` → `"no_ads"`。
        // 键名长度一致、键序不变、JSON 仍然合法，播放器读不到广告、结构校验也看不出缺键。
        //
        // adBreakHeartbeatParams 不在改名表里：名字像广告，其实是播放心跳，动了会破坏正片播放。
        const 广告键名映射 = {
            adPlacements: 'no_ads',
            adSlots: 'no_ads',
            playerAds: 'no_ads',
            adBreakParams: 'no_ads'
        };

        // 文本层改名：一次正则扫过，不 parse / 不 stringify。
        // 为什么优先文本层：player 响应动辄几百 KB、next/browse 上 MB，parse 一遍就是几十毫秒，
        // 而文本替换是单次 O(n) 扫描，还能原样保留键序、空白与数字精度（parse 会丢精度）。
        const 广告键文本正则 = /"(adPlacements|adSlots|playerAds|adBreakParams)"\s*:/g;

        // ---- 检测载荷（「使用广告拦截器违反服务条款」这张墙）----
        // 这张墙的数据同样是从网络层下发的：它出现在 get_watch / next 的 UI 树里，
        // 渲染时直接把播放器区域替换成墙。等它渲染出来再删 DOM 就晚了——Polymer 会重建，
        // 播放器已被标记成 player-unavailable。所以必须在响应交给页面之前就拿掉。
        // 匹配面故意放宽到「键名里带 enforcement / adblock」：YouTube 换字段名的频率远高于换语义。
        const 检测载荷键正则 = /enforcement|adblock|ad_block|blockerDetected/i;
        const 检测载荷文本正则 = /enforcement|广告拦截|adblock|ad blocker|违反 YouTube 服务条款/i;

        let 载荷剥离计数 = 0; // 累计摘掉的检测载荷条数（诊断用）

        // 对象层净化：给「初始数据钩子」这类拿到的已经是对象的场景用。
        // 迭代式（显式栈，不用递归）：YouTube 的响应嵌套深、体积大，递归容易把调用栈打爆。
        // 用 Set 防环，null / 原始值直接跳过。
        function 净化对象(根对象) {
            if (!根对象 || typeof 根对象 !== 'object') return 0;
            let 命中 = 0;
            const 待处理 = [根对象];
            const 已访问 = new Set();

            while (待处理.length > 0) {
                const 当前 = 待处理.pop();
                if (!当前 || typeof 当前 !== 'object') continue;
                if (已访问.has(当前)) continue; // 防环：正常 JSON 不会有环，但外来对象可能有
                已访问.add(当前);

                if (Array.isArray(当前)) {
                    for (let i = 0; i < 当前.length; i++) {
                        const 元素 = 当前[i];
                        if (元素 && typeof 元素 === 'object') 待处理.push(元素);
                    }
                    continue;
                }

                // Shorts：广告项靠 adClientParams.isAd 标记，这里置 false 而不是删键——
                // 下游代码会直接读这个字段，删了会拿到 undefined 而报错。
                const 客户端参数 = 当前.adClientParams;
                if (客户端参数 && typeof 客户端参数 === 'object' && 客户端参数.isAd === true) {
                    try { 客户端参数.isAd = false; 命中++; } catch (e) { }
                }

                // 先收集、后改键：在 for...in 里增删键会让遍历顺序变成实现相关行为。
                const 待改名 = [];
                const 待删除 = [];
                const 待下钻 = [];

                for (const 键 in 当前) {
                    if (!Object.prototype.hasOwnProperty.call(当前, 键)) continue;
                    if (Object.prototype.hasOwnProperty.call(广告键名映射, 键)) {
                        待改名.push(键);
                        continue;
                    }
                    if (检测载荷键正则.test(键)) {
                        待删除.push(键);
                        continue;
                    }
                    const 值 = 当前[键];
                    if (值 && typeof 值 === 'object') 待下钻.push(值);
                }

                待改名.forEach(键 => {
                    try {
                        const 值 = 当前[键];
                        delete 当前[键];
                        当前[广告键名映射[键]] = 值;
                        命中++;
                    } catch (e) { /* 不可配置字段，跳过 */ }
                });

                待删除.forEach(键 => {
                    try { delete 当前[键]; 命中++; 载荷剥离计数++; } catch (e) { }
                });

                待下钻.forEach(值 => 待处理.push(值));
            }
            return 命中;
        }

        // 部分响应会把墙塞进 player 响应的 playabilityStatus.errorScreen（播放器直接「不可播放」），
        // 这种情况 DOM 层怎么处理都没用，必须把状态改回来。
        //
        // 判据（0.11.2 收紧）：
        //   ① 只有 streamingData 里还有流才翻 ERROR→OK —— 这是最硬的信号：真的版权/地区/私享
        //      视频根本不会带 streamingData，而媒体本身是给的，外层那个 ERROR 才是挡板。
        //   ② 0.11.2：ERROR 且无流时一律不翻状态（旧版在「无流但文案像挡板」时也会翻）。
        //      为什么改：无流时翻成 OK 也放不出媒体，只会把错误屏数据抹掉——播放器既不播、
        //      也不渲染任何提示，用户面对的就是一块沉默的纯黑。无流 + 挡板文案的场合只解除
        //      布局封锁（data-ns-unblocked），错误数据原样保留，交给硬不可播/救援放弃通路
        //      把真实错误放出来——宁可让用户看到 YouTube 自己的错误文案，也不许沉默黑屏。
        // 注意：本函数必须在 净化对象 之前跑——净化对象会把 errorScreen 里的 enforcement 字段删掉，
        // 删完就再也没法靠文案判断了（0.9.0 首版就是这么把自己坑了：墙被删成空白错误屏，
        // 状态还是 ERROR，用户看到的是「出了点问题」而不是能播的画面）。
        //
        // 保留现场 参数（0.11.2 新增）：只会在 播放器救援巡检 对「播放器实时持有的活对象」
        // 就地翻转时传 true。区别在错误数据的处理：
        //   · false（网络层/初始数据路径）：delete errorScreen/reason —— 响应体要序列化交回页面，
        //     把墙载荷整条摘掉是这一层的本职；
        //   · true（活对象路径）：不删键，只翻 status。对活对象删键等于销毁「唯一的错误证据」——
        //     一旦后续媒体挂不上、救援走到放弃，播放器连重新渲染真实错误的原料都没有了；
        //     status=OK 时 errorScreen 本来就不会被渲染，留着无害。同时把原文存档进 原错误存档。
        let 原错误存档 = null; // 0.11.2：就地翻转活响应前存下的原始错误数据（原因 + 错误屏 JSON），诊断备查

        function 解除播放阻断(数据, 保留现场) {
            const 状态 = 数据 && 数据.playabilityStatus;
            if (!状态 || typeof 状态 !== 'object') return 0;
            if (状态.status !== 'ERROR') return 0;

            const 流 = 数据.streamingData;
            const 有流 = !!(流 && ((流.adaptiveFormats && 流.adaptiveFormats.length) || (流.formats && 流.formats.length)));

            let 文本 = '';
            try { 文本 = JSON.stringify(状态.errorScreen || {}); } catch (e) { }
            const 像挡板 = 检测载荷文本正则.test(文本);

            // 0.11.2：无流时不翻状态（见上方判据②）。挡板文案命中时顺手解除布局封锁，
            // 让 player-unavailable 的整行宽黑屏布局先放开，错误屏才有地方渲染。
            if (!有流) {
                if (像挡板) {
                    try { document.documentElement.setAttribute('data-ns-unblocked', '1'); } catch (e) { }
                }
                return 0;
            }

            try {
                if (保留现场 === true) {
                    // 活对象路径：存档原始错误数据，不删键（理由见上方 保留现场 注释）
                    try {
                        原错误存档 = {
                            原因: (状态.reason === undefined || 状态.reason === null) ? '' : String(状态.reason),
                            错误屏: 文本
                        };
                    } catch (e) { }
                } else {
                    delete 状态.errorScreen;
                    delete 状态.reason;
                }
                状态.status = 'OK';
                载荷剥离计数++;
                // 解封成功后打标记：播放器已经能出画面，但页面上那层「出了点问题」的错误屏是
                // 按旧状态渲染的，不会自己消失（实测视频已在播、画面却被盖住）。
                // 这个标记只用于 CSS 隐藏错误屏，和「检测到墙」的 data-ns-unblocked 相互独立，
                // 避免墙消失后错误屏又被放出来。
                try { document.documentElement.setAttribute('data-ns-recovered', '1'); } catch (e) { }
                return 1;
            } catch (e) {
                return 0;
            }
        }

        // 文本层净化：广告字段改名 + （必要时）深度摘除检测载荷。
        // 返回值里的 命中 用于统计面板的「广告过滤」计数。
        function 净化文本(原文) {
            let 广告命中 = 0;
            let 改写 = 原文;
            try {
                改写 = 原文.replace(广告键文本正则, function (整段, 键名) {
                    广告命中++;
                    return '"no_ads":';
                });
            } catch (e) {
                return { 改写: 原文, 命中: 0 };
            }

            // 只有真出现「结构级」痕迹时才付 parse 的代价：
            //   · 检测载荷（墙）—— 必须整条摘掉，文本替换做不到；
            //   · Shorts 的 "isAd":true —— 要就地翻成 false，而不是删键（下游会直接读它）。
            // 其余情况（绝大多数响应）到这一行就返回，不 parse、不 stringify。
            if (!检测载荷文本正则.test(改写) && !短广告标记正则.test(改写) && !播放阻断标记正则.test(改写)) {
                return { 改写: 改写, 命中: 广告命中 };
            }

            let 数据;
            try {
                数据 = JSON.parse(改写);
            } catch (e) {
                // 不是合法 JSON（或已是流式分片）：保持文本层改名结果，不做深度处理
                return { 改写: 改写, 命中: 广告命中 };
            }
            // 顺序不能反：先解挡板再净化。净化对象会把 errorScreen 里的 enforcement 字段删掉，
            // 删完就没法再靠文案判断「这条 ERROR 是不是广告拦截墙」了。
            const 深度命中 = 解除播放阻断(数据) + 净化对象(数据);
            if (深度命中 <= 0) return { 改写: 改写, 命中: 广告命中 };
            try {
                return { 改写: JSON.stringify(数据), 命中: 广告命中 + 深度命中 };
            } catch (e) {
                return { 改写: 改写, 命中: 广告命中 };
            }
        }

        // 只清洗这些地址：全站范围钩子既有性能开销，也容易误伤别的接口。
        // 单条正则覆盖：player（含 ? 参数形式）、get_watch（首屏与 SPA 导航）、next（SPA 翻页，
        // 检测载荷主要从这里下来）、browse / search（首页与搜索结果里的信息流广告）、
        // playlist、Shorts 的 reel_item_watch / reel_watch_sequence、以及 SPA 预取用的 www.youtube.com/watch?。
        // 0.8.x 漏了 next/browse，等于把「墙」和「信息流广告」两条主通道整个放行了。
        const 需净化正则 = /\/youtubei\/v1\/(?:player|get_watch|next|browse|search|playlist|resolve_url|reel\/reel_item_watch|reel\/reel_watch_sequence)|www\.youtube\.com\/watch\?/;
        function 需改写地址(url) {
            if (typeof url !== 'string' || url === '') return false;
            return 需净化正则.test(url);
        }

        // 便宜的预检：文本里连一个可疑键都没有就直接放行，省掉正则替换。
        // 特别注意必须带上 `"status":"ERROR"`：被封的 player 响应往往**一个广告字段都没有**，
        // 只有一条 ERROR + 一整份 streamingData。0.9.0/0.9.1 就是因为漏了这个而整条放行，
        // 于是「墙没了、流也在、但播不动」——排查了整整一轮。
        const 预检正则 = /"adPlacements"|"adSlots"|"playerAds"|"adBreakParams"|"isAd"|enforcement|广告拦截|"status"\s*:\s*"ERROR"/i;

        // Shorts 的广告标记：结构级处理（翻成 false）而不是文本替换
        const 短广告标记正则 = /"isAd"\s*:\s*true/;

        // 播放被挡：被封的 player 响应只有一条 ERROR（文案可能只是「出了点问题」），
        // 广告字段一个都没有。这个标记必须同时进预检和深度净化两道门，
        // 少一处就会出现「墙没了、流也在、但播不动」。
        const 播放阻断标记正则 = /"status"\s*:\s*"ERROR"/i;

        // 反检测硬化：钩子必须「看起来还是原生函数」。
        // 0.8.x 的写法是普通函数 + 给自己的 toString 打补丁，破绽留了两处：
        //   ① 普通函数自带 prototype 属性，而原生 fetch 没有 —— `'prototype' in window.fetch`
        //      一行探针就能识破（YouTube 的自我保护脚本里现成有这类检查）；
        //   ② 只对齐了 toString / name / length，属性描述符与「是不是构造函数」仍然对不上。
        // 改成 Proxy 包住原生函数，只在 apply 里拦截调用，其它一律透传：
        //   · Function.prototype.toString(proxy) 天然返回 "function () { [native code] }"
        //   · prototype / name / length / 描述符全与原生一致，无可观测差异
        //   · 不碰任何原型链，特征面最小
        // 唯一要补的是「名字」：Proxy 的 toString 是通用形态（不带函数名），而原生是
        // "function fetch() { [native code] }"。所以再给 get 钩子返回一个复读原始源码串的 toString，
        // 这样 `String(window.fetch)` 与原函数逐字相同，两种探针同时通过。
        function 代理原生(原函数, 应用钩子) {
            const 原生源码 = Function.prototype.toString.call(原函数);
            const 源码复读 = function toString() { return 原生源码; };
            return new Proxy(原函数, {
                apply(目标, 调用者, 实参) {
                    return 应用钩子.call(调用者, 目标, 实参);
                },
                get(目标, 键, 接收者) {
                    if (键 === 'toString') return 源码复读;
                    return Reflect.get(目标, 键, 接收者);
                }
            });
        }

        // ---- fetch 钩子 ----
        const 原生fetch = window.fetch;
        if (typeof 原生fetch === 'function') {
            const 改写fetch = 代理原生(原生fetch, function (目标, 实参) {
                const 输入 = 实参[0];
                const 地址 = (typeof 输入 === 'string') ? 输入 : ((输入 && 输入.url) || '');
                // 不匹配的请求原样透传：YouTube 页面请求量极大，这条路径必须零额外开销
                if (!网络剥离启用 || !需改写地址(地址)) return 目标.apply(this, 实参);

                return 目标.apply(this, 实参).then(function (响应) {
                    try {
                        // 这些情况一律不动：跨域不透明响应读不到 body；204 / 非 2xx 也没有可清洗的 body
                        if (!响应 || !响应.ok || 响应.status === 204) return 响应;
                        if (响应.type === 'opaque' || 响应.type === 'opaqueredirect') return 响应;
                        const 内容类型 = 响应.headers.get('content-type') || '';
                        if (内容类型.indexOf('json') === -1) return 响应;

                        // 必须 clone：直接读 text() 会把 body 消耗掉，调用方就拿不到数据了
                        return 响应.clone().text().then(function (文本) {
                            // 便宜预检：连一个可疑键都没有就直接放行，省掉整轮正则
                            if (文本.length < 20 || !预检正则.test(文本)) return 响应;
                            const 结果 = 净化文本(文本);
                            // 命中 0 时返回原响应：少一次 Response 构造，也少一点可被观测的差异
                            if (结果.命中 <= 0) return 响应;
                            上报网络命中(结果.命中);

                            const 新响应 = new Response(结果.改写, {
                                status: 响应.status,
                                statusText: 响应.statusText,
                                headers: 响应.headers
                            });
                            // 重建后的 Response.url 是空串，YouTube 有些代码会读它做分支判断，补回去
                            try {
                                Object.defineProperty(新响应, 'url', { value: 响应.url, configurable: true });
                            } catch (e) { }
                            // 0.11.2：同理补回 redirected——Response 构造器重建后会丢失它，
                            // 页面里同样存在读它判断「这条响应是否经历过重定向」的分支
                            try {
                                Object.defineProperty(新响应, 'redirected', { value: 响应.redirected, configurable: true });
                            } catch (e) { }
                            return 新响应;
                        }).catch(function () { return 响应; });
                    } catch (e) {
                        // 任何异常都放行原响应：绝不能让 YouTube 的请求因为我们的钩子失败
                        return 响应;
                    }
                });
            });

            try {
                window.fetch = 改写fetch;
            } catch (e) {
                try {
                    Object.defineProperty(window, 'fetch', { value: 改写fetch, configurable: true, writable: true });
                } catch (e2) {
                    logWarn('fetch 钩子安装失败:', e2 && e2.message);
                }
            }
        } else {
            logWarn('当前环境没有 fetch，跳过网络层净化');
        }

        信标里程碑('③ fetch 钩子');

        // ---- XMLHttpRequest 钩子 ----
        // YouTube 的 Innertube 有一部分接口走 XHR，只在 fetch 上做清洗会漏掉这些请求。
        const XHR地址表 = new WeakMap();   // 实例 → 本次请求地址（open 时旁记）
        const XHR文本缓存 = new WeakMap(); // 实例 → { 原文, 改写 }，避免页面反复读 responseText 时重复解析
        const 原生XHROpen = window.XMLHttpRequest && window.XMLHttpRequest.prototype.open;

        if (typeof 原生XHROpen === 'function') {
            const 改写open = 代理原生(原生XHROpen, function (目标, 实参) {
                try {
                    // 只旁记地址，open 的参数与行为完全交回原生实现，不做任何改动
                    XHR地址表.set(this, (typeof 实参[1] === 'string') ? 实参[1] : String(实参[1] || ''));
                    XHR文本缓存.delete(this); // 新请求开始，上一次的缓存作废
                } catch (e) { }
                return 目标.apply(this, 实参);
            });
            try {
                window.XMLHttpRequest.prototype.open = 改写open;
            } catch (e) {
                logWarn('XHR open 钩子安装失败:', e && e.message);
            }

            // 把一段原始 JSON 文本洗净（带实例级缓存，供 responseText / response 两个 getter 复用）
            function 取净化后文本(xhr, 原文本) {
                const 缓存 = XHR文本缓存.get(xhr);
                if (缓存 && 缓存.原文 === 原文本) return 缓存.改写;
                if (原文本.length < 20 || !预检正则.test(原文本)) {
                    XHR文本缓存.set(xhr, { 原文: 原文本, 改写: 原文本 });
                    return 原文本;
                }
                const 结果 = 净化文本(原文本);
                if (结果.命中 <= 0) {
                    XHR文本缓存.set(xhr, { 原文: 原文本, 改写: 原文本 });
                    return 原文本;
                }
                上报网络命中(结果.命中);
                XHR文本缓存.set(xhr, { 原文: 原文本, 改写: 结果.改写 });
                return 结果.改写;
            }

            // 该实例这次响应是否值得处理：readyState / 地址双重判断，不满足就零开销返回原生值
            function 需处理响应(xhr) {
                if (!网络剥离启用) return false;
                if (xhr.readyState !== 4) return false;
                return 需改写地址(XHR地址表.get(xhr));
            }

            const 原responseText描述符 = Object.getOwnPropertyDescriptor(window.XMLHttpRequest.prototype, 'responseText');
            if (原responseText描述符 && typeof 原responseText描述符.get === 'function') {
                const 原responseTextGetter = 原responseText描述符.get;
                try {
                    Object.defineProperty(window.XMLHttpRequest.prototype, 'responseText', {
                        configurable: 原responseText描述符.configurable,
                        enumerable: 原responseText描述符.enumerable,
                        get: 代理原生(原responseTextGetter, function (目标) {
                            const 原生值 = 目标.call(this);
                            try {
                                if (!需处理响应(this)) return 原生值;
                                if (typeof 原生值 !== 'string' || 原生值 === '') return 原生值;
                                return 取净化后文本(this, 原生值);
                            } catch (e) {
                                return 原生值;
                            }
                        })
                    });
                } catch (e) {
                    logWarn('responseText getter 覆写失败:', e && e.message);
                }
            }

            const 原response描述符 = Object.getOwnPropertyDescriptor(window.XMLHttpRequest.prototype, 'response');
            if (原response描述符 && typeof 原response描述符.get === 'function') {
                const 原responseGetter = 原response描述符.get;
                try {
                    Object.defineProperty(window.XMLHttpRequest.prototype, 'response', {
                        configurable: 原response描述符.configurable,
                        enumerable: 原response描述符.enumerable,
                        get: 代理原生(原responseGetter, function (目标) {
                            const 原生值 = 目标.call(this);
                            try {
                                if (!需处理响应(this)) return 原生值;
                                const 类型 = this.responseType;
                                if (类型 === 'json') {
                                    // responseType='json' 时原生 getter 已经返回对象，就地净化后返回同一引用，
                                    // 调用方持有的比对/缓存引用才不会失效
                                    if (原生值 && typeof 原生值 === 'object') {
                                        const 命中数 = 解除播放阻断(原生值) + 净化对象(原生值);
                                        if (命中数 > 0) 上报网络命中(命中数);
                                    }
                                    return 原生值;
                                }
                                if (类型 === '' || 类型 === 'text') {
                                    if (typeof 原生值 !== 'string' || 原生值 === '') return 原生值;
                                    return 取净化后文本(this, 原生值);
                                }
                                // blob / arraybuffer / document 等类型不碰，原样返回
                                return 原生值;
                            } catch (e) {
                                return 原生值;
                            }
                        })
                    });
                } catch (e) {
                    logWarn('response getter 覆写失败:', e && e.message);
                }
            }
        } else {
            logWarn('当前环境没有 XMLHttpRequest，跳过网络层剥离的 XHR 分支');
        }

        信标里程碑('④ XHR 钩子');

        // ---- 初始数据钩子 ----
        // ytInitialPlayerResponse / ytInitialData 来自页面内联 <script> 里的 `var ... = {...}`，
        // 赋值发生在解析 HTML 的那一刻，所以必须用 window 上的存取器拦截写入，事后再找就晚了。
        const 初始数据键表 = ['ytInitialPlayerResponse', 'ytInitialData'];
        const 初始数据存储 = { ytInitialPlayerResponse: undefined, ytInitialData: undefined };

        初始数据键表.forEach(function (键名) {
            try {
                const 已存在 = window[键名];
                if (已存在 && typeof 已存在 === 'object') {
                    // 极端情况：脚本注入偏晚，页面已经赋过值 → 就地洗一次
                    const 命中数 = 解除播放阻断(已存在) + 净化对象(已存在);
                    if (命中数 > 0) 上报网络命中(命中数);
                    初始数据存储[键名] = 已存在;
                }
                Object.defineProperty(window, 键名, {
                    configurable: true, // 保持可配置：万一别的脚本要重新定义，不能因我们而抛错
                    enumerable: true,
                    get: function () { return 初始数据存储[键名]; },
                    set: function (值) {
                        try {
                            if (网络剥离启用) {
                                const 命中数 = 解除播放阻断(值) + 净化对象(值);
                                if (命中数 > 0) 上报网络命中(命中数);
                            }
                        } catch (e) { }
                        初始数据存储[键名] = 值;
                    }
                });
            } catch (e) {
                logWarn('初始数据钩子安装失败:', 键名, e && e.message);
            }
        });

        // 兜底扫描：内联脚本可能赶在钩子装好之前就执行完，或走了非赋值的写入路径。
        // 净化是幂等的（洗过一遍再洗命中数就是 0），所以多扫几次没有副作用。
        function 扫描初始数据() {
            if (!网络剥离启用) return;
            初始数据键表.forEach(function (键名) {
                try {
                    const 值 = window[键名];
                    if (!值 || typeof 值 !== 'object') return;
                    const 命中数 = 解除播放阻断(值) + 净化对象(值);
                    if (命中数 > 0) {
                        logOk('初始数据兜底净化 ' + 键名 + ' 命中 ' + 命中数 + ' 处');
                        上报网络命中(命中数);
                    }
                } catch (e) { }
            });
        }
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', 扫描初始数据, { once: true });
        } else {
            setTimeout(扫描初始数据, 0);
        }
        setTimeout(扫描初始数据, 1000);
        setTimeout(扫描初始数据, 3000);

        信标里程碑('⑤ 初始数据钩子');

        // ===== 广告拦截核心（三层，全部对齐 uBlock Origin 的现行打法） =====
        // 0.8.x 的教训：只做「删广告字段 + 删广告 DOM」并不够——YouTube 的检测不看你拦了什么，
        // 而看你的「行为指纹」像不像人。它在播放器里埋了三处可信度探针，只要命中一处就上报：
        //   ① 跳过按钮的点击事件 isTrusted === false（脚本化点击）；
        //   ② seek 事件的 isTrusted 状态（脚本化跳转）；
        //   ③ 播放位置增长快于墙钟时间（倍速/直接拉到片尾）。
        // 上报走 biscotti 申诉令牌里的 `biscottiBasedDetection`，服务端据此决定「节流可播性」还是直接下发墙。
        // 所以本版的处理原则是：
        //   1. 网络层 —— player / get_watch / next / browse 响应交给页面之前，把广告编排字段**改名**
        //      （不改结构、不改长度量级），并把「墙」的载荷整条摘掉。广告请求根本不会发出，
        //      墙也从来不存在——这是唯一能同时干掉「广告」和「墙」的一层。
        //   2. 页面层 —— 信息流/侧栏广告只用 CSS 隐藏，**不删节点**：删节点会破坏「节点是否还在」这类
        //      存在性校验，隐藏不会；播放器内部容器（#player-ads、.ytp-ad-*）一个都不碰。
        //   3. 兜底层 —— 万一墙已经渲染出来（服务端早已标记过本会话）：隐藏而不移除、解除
        //      player-unavailable、重试播放；仍然卡住就按 uBO 的做法调 loadVideoById 重新拉流。
        // 定时器保留 ±随机 jitter，打破固定间隔的可预测模式。

        logOk('v0.11.6 初始化完成（策略：网络层改写 + 反检测对齐 uBO）');

        // ===== 功能开关（持久化到 localStorage） =====
        // 气泡执行提示 / 自动切换画质 / 统计信息汉化 / 网速单位转换 / 预测倒赞数据：默认开启。
        // v3 相对 v2 的变化：广告策略从「DOM 层暴力处理」整体改为「网络层响应剥离」，
        // 旧的 5 个开关（强显跳过按钮 / 广告时段静音 / 广告横幅移除 / 自动恢复播放）重构为 4 个新开关。
        // v4 相对 v3 的变化（0.11.5）：「网络广告剥离」「页面广告清理」合并为单一「广告过滤」总开关——
        // 两层本就是同一条广告链路的上下游（网络层断数据、页面层兜底已渲染节点），拆成两个开关
        // 只会出现「关一半」的中间态；合并后开即全链路、关即全链路，语义一目了然。
        const 设置键 = 'nextshield_adb_options_v4';
        const 旧设置键 = 'nextshield_adb_options_v3';
        const 更旧设置键 = 'nextshield_adb_options_v2';
        const 选项 = {
            气泡执行提示: true,
            自动画质模式: 'best',
            统计信息汉化: true,
            网速单位转换: true,
            倒赞比例条: true,
            预测倒赞数据: true,
            // ---- 广告过滤开关（默认全开） ----
            广告过滤: true, // 🚫 总开关：网络层剥离（播放器+信息流广告数据）+ 页面级广告位兜底隐藏，两层同时启停
            违规弹窗处理: true, // 🛡️ 处理「广告拦截器违反服务条款」类弹窗
            年龄限制绕过: true, // 🔞 绕过年龄验证弹窗
            调试模式: false
        };

        // 读取存档：v3 读不到 / 为空（或损坏）时回退读 v2，返回 { 数据, 需迁移 }
        function 读取选项存档() {
            try {
                const v4 = JSON.parse(localStorage.getItem(设置键) || 'null');
                if (v4 && typeof v4 === 'object' && Object.keys(v4).length > 0) return { 数据: v4, 需迁移: false };
            } catch (e) {
                logWarn('v4 选项存档损坏，尝试回退 v3:', e && e.message);
            }
            try {
                const v3 = JSON.parse(localStorage.getItem(旧设置键) || 'null');
                if (v3 && typeof v3 === 'object' && Object.keys(v3).length > 0) return { 数据: v3, 需迁移: true };
            } catch (e) {
                logWarn('v3 选项存档损坏，尝试回退 v2:', e && e.message);
            }
            try {
                const v2 = JSON.parse(localStorage.getItem(更旧设置键) || 'null');
                if (v2 && typeof v2 === 'object') return { 数据: v2, 需迁移: true };
            } catch (e) {
                logWarn('v2 选项存档损坏，使用默认值:', e && e.message);
            }
            return { 数据: null, 需迁移: false };
        }

        function 加载选项() {
            try {
                const 结果 = 读取选项存档();
                const 存档 = 结果.数据;
                if (!存档) {
                    调试模式启用 = !!选项.调试模式;
                    网络剥离启用 = !!选项.广告过滤;
                    logInfo('未找到选项存档，使用默认值:', { ...选项 });
                    return;
                }

                // 改过名的两项先迁移过去，后续逻辑只认新名字（否则老用户的两个开关会被重置成默认值）
                if (存档.广告横幅移除 !== undefined && 存档.页面广告清理 === undefined) {
                    存档.页面广告清理 = 存档.广告横幅移除;
                }
                if (存档.自动恢复播放 !== undefined && 存档.违规弹窗处理 === undefined) {
                    存档.违规弹窗处理 = 存档.自动恢复播放;
                }
                // v3 → v4（0.11.5）：「网络广告剥离」「页面广告清理」合并为「广告过滤」。
                // v3 存档：任一曾开启即继承开启（两层本就是同一条链路的上下游）；
                // v2 老存档没有网络层开关，而 v3 升级时网络层本就默认开启，同样按开启继承。
                if (存档.广告过滤 === undefined) {
                    存档.广告过滤 = (存档.网络广告剥离 === undefined)
                        ? true
                        : (存档.网络广告剥离 === true || 存档.页面广告清理 === true);
                }

                // boolean 型开关统一按同名 key 透传，新增开关时不用再改这里
                const 布尔开关键表 = [
                    '气泡执行提示', '统计信息汉化', '网速单位转换', '倒赞比例条', '预测倒赞数据', '调试模式',
                    '广告过滤', '违规弹窗处理', '年龄限制绕过'
                ];
                布尔开关键表.forEach(k => {
                    if (typeof 存档[k] === 'boolean') 选项[k] = 存档[k];
                });

                // 自动画质模式：字符串三态；兼容更早的「自动最优画质」布尔版
                if (typeof 存档.自动画质模式 === 'string') {
                    if (['best', '1080p', 'off'].includes(存档.自动画质模式)) {
                        选项.自动画质模式 = 存档.自动画质模式;
                    }
                } else if (typeof 存档.自动最优画质 === 'boolean') {
                    选项.自动画质模式 = 存档.自动最优画质 ? 'best' : 'off';
                }

                // v1 时代的「快速处理」早已废弃，读到只提示不采纳
                if (typeof 存档.快速处理 === 'boolean') {
                    logInfo('检测到旧版广告过滤开关「快速处理」，已忽略');
                }

                调试模式启用 = !!选项.调试模式;
                if (!['best', '1080p', 'off'].includes(选项.自动画质模式)) 选项.自动画质模式 = 'best';
                网络剥离启用 = !!选项.广告过滤;
                logInfo('已加载功能开关:', { ...选项 });

                // 首次迁移完成后立刻落盘到 v3，避免下次启动又走一遍回退逻辑
                if (结果.需迁移) {
                    保存选项();
                    logOk('选项存档已迁移到 v4');
                }
            } catch (e) {
                logWarn('功能开关存档损坏，使用默认值:', e);
            }
        }

        function 保存选项() {
            try { localStorage.setItem(设置键, JSON.stringify(选项)); } catch (e) { }
        }

        // 广告处理均是被动特性，对应开关开启时才需要监听播放器 class 变化。
        // 各处理函数内部已自行检查开关，无需在主循环层面统一门控。
        // 3 项全关时才停止播放器观察器。
        function 视频广告处理启用() {
            return 选项.广告过滤 || 选项.违规弹窗处理 || 选项.年龄限制绕过;
        }

        // 同步网络层开关、页面层 CSS 总闸与观察器存活状态。
        // 「广告过滤」是唯一真正决定钩子行为的开关，关掉后钩子退化成纯透传（零开销）；
        // 页面层的 CSS 隐藏规则全部挂在 html[data-ns-ad-on] 上，摘掉属性即整体失效。
        function 同步广告过滤状态() {
            try {
                if (选项.广告过滤) {
                    document.documentElement.setAttribute('data-ns-ad-on', '1');
                } else {
                    document.documentElement.removeAttribute('data-ns-ad-on');
                }
            } catch (e) { }
            网络剥离启用 = !!选项.广告过滤;
            if (!视频广告处理启用()) {
                if (播放器观察器) {
                    播放器观察器.disconnect();
                    播放器观察器 = null;
                }
                已绑定播放器 = null;
            }
        }

        // ===== 全局状态 =====
        let 画质已提升 = false; // 当前视频是否已提升画质（切视频时重置）
        const 最近通知记录 = new Map(); // 通知冷却记录：键=类型+消息，值=上次弹出时间戳
        const 播放器广告类名 = ['ad-showing', 'ad-interrupting', 'ytp-ad-player-overlay', 'ytp-ad-display-override'];
        let 播放器观察器 = null;
        let 已绑定播放器 = null;

        // ===== 拦截统计（持久化到 localStorage，刷新页面也不丢） =====
        // 3 项广告过滤策略（显示名统一 6 字对齐；「广告过滤」是存储键，面板显示名见 HTML）。
        // 「广告过滤」聚合网络层与页面层的命中数（0.11.5 起两层共用一个开关与计数）。
        // 计数会显示在该开关左侧。总数 = 各策略计数之和（动态求和，不单独存）。
        const 策略键表 = [
            '广告过滤',
            '违规弹窗处理',
            '年龄限制绕过'
        ];
        const 统计 = {};
        策略键表.forEach(k => { 统计[k] = 0; });
        const 存档键 = 'nextshield_adb_stats_v1';

        function 统计总数() {
            return 策略键表.reduce((n, k) => n + (统计[k] || 0), 0);
        }

        // 旧策略的历史计数按新名字继承，免得用户升级后看到计数归零：
        //   v2 → v3：广告横幅移除 → 页面广告清理；自动恢复播放 → 违规弹窗处理；
        //   v3 → v4（0.11.5）：网络广告剥离 / 页面广告清理 / 广告横幅移除 全部并入「广告过滤」。
        // 另外两项（强显跳过按钮 / 广告时段静音）已无对应策略，直接丢弃。
        const 旧统计键映射 = {
            '广告横幅移除': '广告过滤',
            '网络广告剥离': '广告过滤',
            '页面广告清理': '广告过滤',
            '自动恢复播放': '违规弹窗处理'
        };

        function 加载统计() {
            try {
                const 存档 = JSON.parse(localStorage.getItem(存档键) || '{}');
                策略键表.forEach(k => { 统计[k] = Number.isFinite(存档[k]) ? 存档[k] : 0; });
                Object.keys(旧统计键映射).forEach(旧键 => {
                    const 数量 = 存档[旧键];
                    if (Number.isFinite(数量)) 统计[旧统计键映射[旧键]] += 数量;
                });
                logInfo('已加载历史统计:', { ...统计 });
            } catch (e) {
                logWarn('统计存档损坏，从 0 重新开始:', e);
            }
        }

        function 保存统计() {
            try { localStorage.setItem(存档键, JSON.stringify(统计)); } catch (e) { }
        }

        信标里程碑('⑥ 选项与统计');

        // 注：以下名字保持英文，因为它们是 DOM / YouTube API / CSS 类名，改成中文会失效：
        //   - CSS 类名（nextshield-stats、nextshield-notification 等）：在 <style> 和 querySelector 中互相对应
        //   - YouTube 的 DOM 选择器（.ad-showing、#movie_player、ytd-... 等）
        //   - YouTube 播放器 API（getAvailableQualityLevels、setPlaybackQualityRange 等）

        // ===== 注入样式 =====
        function 应用增强样式() {
            if (document.querySelector('#nextshield-style')) return; // 幂等，避免重复注入
            const 样式 = document.createElement('style');
            样式.id = 'nextshield-style';
            样式.textContent = `
                /* ===== 常驻统计面板（右下角，始终可见） ===== */
                .nextshield-stats {
                    position: fixed;
                    bottom: 20px;
                    right: 20px;
                    z-index: 2147483647;
                    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                    color: #fff;
                    user-select: none;
                    cursor: grab;
                    opacity: 0;
                    transform: translateY(20px);
                    transition: opacity .4s ease, transform .4s cubic-bezier(.18,.89,.32,1.28), left 0s, top 0s;
                }
                .nextshield-stats.ns-ready { opacity: 1; transform: translateY(0); }
                /* 拖动中：关闭过渡动画（避免跟手卡顿），光标切换为「正在抓取」 */
                .nextshield-stats.ns-dragging {
                    transition: none !important;
                    cursor: grabbing !important;
                }
                /* 按钮 / 下拉框 / 开关这些可交互元素维持普通指针样式，不被拖动光标覆盖 */
                .nextshield-stats button,
                .nextshield-stats select,
                .nextshield-stats .ns-toggle {
                    cursor: pointer;
                }

                .ns-header {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    padding: 10px 16px;
                    background: rgba(15, 15, 20, .82);
                    border: 1px solid rgba(255,255,255,.12);
                    border-radius: 999px;
                    box-shadow: none;
                    backdrop-filter: blur(10px);
                    font-size: 13px;
                    font-weight: 600;
                    white-space: nowrap;
                    transition: background .25s ease, transform .5s ease;
                }
                .ns-header:hover { background: rgba(30, 30, 40, .9); }
                .ns-shield { font-size: 16px; filter: drop-shadow(0 0 4px rgba(80,200,120,.8)); flex-shrink: 0; }
                .ns-total {
                    min-width: 18px;
                    text-align: center;
                    color: #51cf66;
                    font-variant-numeric: tabular-nums;
                    flex-shrink: 0;
                }
                .ns-arrow { display: inline-flex; align-items: center; justify-content: center; width: 18px; height: 18px; opacity: .6; transition: transform .25s ease; flex-shrink: 0; }
                .ns-arrow svg { width: 16px; height: 16px; fill: none; stroke: #fff; stroke-width: 2.5; stroke-linecap: round; stroke-linejoin: round; }
                .nextshield-stats.ns-expanded .ns-arrow { transform: rotate(90deg); }

                /* 拦截计数 +1 时头部脉冲一下 */
                .nextshield-stats.ns-bump .ns-header { animation: nsBump .5s ease; }
                @keyframes nsBump {
                    0%   { transform: scale(1); }
                    35%  { transform: scale(1.12); background: rgba(81,207,102,.95); }
                    100% { transform: scale(1); }
                }

                .ns-body {
                    margin-top: 8px;
                    padding: 12px 14px;
                    background: rgba(15, 15, 20, .9);
                    border: 1px solid rgba(255,255,255,.12);
                    border-radius: 14px;
                    box-shadow:none;
                    backdrop-filter: blur(10px);
                    font-size: 12px;
                    font-weight: 500;
                    min-width: 190px;
                    display: none;
                }
                .nextshield-stats.ns-expanded .ns-body { display: block; animation: nsFade .2s ease; }
                @keyframes nsFade { from { opacity: 0; transform: translateY(-6px); } to { opacity: 1; transform: translateY(0); } }

                .ns-row {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    gap: 16px;
                    padding: 5px 0;
                    opacity: .92;
                }
                .ns-row b { font-weight: 700; font-variant-numeric: tabular-nums; color: #fff; }
                .ns-row-status b { color: #51cf66; font-size: 11px; }

                .ns-strategy {
                    margin-top: 6px;
                    padding-top: 8px;
                    border-top: 1px solid rgba(255,255,255,.1);
                }

                /* 策略开关左侧的拦截计数徽标 */
                .ns-toggle-label { display: inline-flex; align-items: center; gap: 6px; }
                .ns-count {
                    min-width: 18px;
                    padding: 0 5px;
                    border-radius: 999px;
                    background: rgba(81,207,102,.22);
                    color: #51cf66;
                    font-size: 10px;
                    font-weight: 700;
                    font-variant-numeric: tabular-nums;
                    text-align: center;
                    line-height: 16px;
                    flex-shrink: 0;
                }
                /* 计数为 0 时淡化，避免一堆 0 抢眼 */
                .ns-count[data-zero] { background: rgba(255,255,255,.08); color: rgba(255,255,255,.35); }

                /* 功能开关勾选项 */
                .ns-toggles {
                    margin-top: 6px;
                    padding-top: 8px;
                    border-top: 1px solid rgba(255,255,255,.1);
                }
                .ns-toggle {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 12px;
                    padding: 5px 0;
                    opacity: .92;
                    cursor: pointer;
                    user-select: none;
                }
                .ns-toggle input { display: none; }
                .ns-toggle-switch {
                    position: relative;
                    width: 30px;
                    height: 16px;
                    background: rgba(255,255,255,.18);
                    border-radius: 999px;
                    transition: background .2s ease;
                    flex-shrink: 0;
                }
                .ns-toggle-switch::after {
                    content: '';
                    position: absolute;
                    top: 2px;
                    left: 2px;
                    width: 12px;
                    height: 12px;
                    background: #fff;
                    border-radius: 50%;
                    transition: transform .2s ease;
                }
                .ns-toggle input:checked + .ns-toggle-switch { background: #51cf66; }
                .ns-toggle input:checked + .ns-toggle-switch::after { transform: translateX(14px); }
                .ns-toggle-select .ns-quality-mode {
                    width: fit-content;
                    min-width: 0;
                    max-width: 100%;
                    height: 26px;
                    padding: 0 8px;
                    border: 1px solid rgba(255,255,255,.14);
                    border-radius: 8px;
                    background: rgba(255,255,255,.08);
                    color: #fff;
                    font-size: 11px;
                    outline: none;
                    cursor: pointer;
                }
                .ns-toggle-select .ns-quality-mode option { color: #111; }

                .ns-actions {
                    display: flex;
                    gap: 8px;
                    margin-top: 8px;
                    padding-top: 8px;
                    border-top: 1px solid rgba(255,255,255,.1);
                }
                .ns-actions button {
                    flex: 1;
                    padding: 5px 8px;
                    background: rgba(255,255,255,.08);
                    border: 1px solid rgba(255,255,255,.12);
                    border-radius: 8px;
                    color: #fff;
                    font-size: 11px;
                    cursor: pointer;
                    transition: background .2s ease;
                }
                .ns-actions button:hover { background: rgba(255,255,255,.18); }

                /* 最小化为一个小盾牌圆点，点击恢复 */
                .nextshield-stats.ns-dots .ns-header,
                .nextshield-stats.ns-dots .ns-body { display: none; }
                .nextshield-stats.ns-dots::before {
                    content: '🛡️';
                    font-size: 18px;
                    display: block;
                    padding: 8px 10px;
                    background: rgba(15,15,20,.82);
                    border: 1px solid rgba(255,255,255,.12);
                    border-radius: 999px;
                    box-shadow: 0 6px 24px rgba(0,0,0,.45);
                    backdrop-filter: blur(10px);
                }

                /* ===== 浮动事件通知（右上角，短暂提示，不拦截点击） ===== */
                .nextshield-notification-stack {
                    position: fixed;
                    top: 20px;
                    right: 20px;
                    z-index: 2147483647;
                    display: flex;
                    flex-direction: column;
                    align-items: flex-end;
                    gap: 8px;
                    pointer-events: none;
                }
                .nextshield-notification {
                    padding: 10px 14px;
                    background: linear-gradient(135deg, rgba(56, 142, 180, .88) 0%, rgba(42, 115, 150, .88) 100%);
                    color: rgba(255,255,255,.96);
                    border-radius: 10px;
                    box-shadow: 0 6px 18px rgba(0,0,0,.22);
                    backdrop-filter: blur(6px);
                    border: 1px solid rgba(255,255,255,.12);
                    z-index: 2147483647;
                    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                    font-size: 12px;
                    font-weight: 500;
                    opacity: 0;
                    transform: translateY(-8px) scale(.98);
                    transition: all .4s cubic-bezier(.18,.89,.32,1.28);
                    max-width: 280px;
                    overflow: hidden;
                    pointer-events: none; /* 通知只是提示，不挡住下面的点击 */
                }
                .nextshield-notification.show { opacity: 1; transform: translateY(0) scale(1); }
                .nextshield-notification.ad-blocked { background: linear-gradient(135deg, rgba(176, 92, 92, .88) 0%, rgba(150, 74, 74, .88) 100%); }
                .nextshield-notification.success { background: linear-gradient(135deg, rgba(79, 152, 95, .88) 0%, rgba(61, 126, 76, .88) 100%); }
                .nextshield-notification.info { background: linear-gradient(135deg, rgba(56, 142, 180, .88) 0%, rgba(42, 115, 150, .88) 100%); }
                .nextshield-notification.warning { background: linear-gradient(135deg, rgba(177, 136, 67, .88) 0%, rgba(149, 111, 49, .88) 100%); }
                .notification-icon { display: inline-block; margin-right: 6px; font-size: 13px; }
                .notification-progress {
                    position: absolute; bottom: 0; left: 0; height: 2px;
                    background: rgba(255,255,255,.22); border-radius: 0 0 10px 10px;
                    animation: nsProgress 3s linear forwards;
                }
                @keyframes nsProgress { from { width: 100%; } to { width: 0%; } }

                /* ===== 页面级广告位：纯 CSS 隐藏（不删 DOM） =====
                   为什么从「删除」改成「隐藏」：删除会引发 YouTube 反复重建同一批广告位，
                   实测形成「删 → 重建 → 再删」的渲染循环（旧版曾把计数刷到 5324）。
                   CSS 隐藏零 churn，也不影响这些节点「存在性」的校验，是目前最稳的做法。

                   门控（0.11.5）：整块规则挂在 html[data-ns-ad-on] 上——「广告过滤」开启时由
                   同步广告过滤状态() 打标记，关闭时摘标记。旧版这批规则无条件生效，
                   「页面广告清理」开关关掉后 CSS 仍在隐藏，开关名实不符，本版修复。

                   🔴 反检测红线：下面这组选择器里绝不能出现 #player-ads、.ytp-ad-*、.ytp-featured-product
                   这类播放器内部容器——YouTube 会校验它们是否真实渲染，一旦被隐藏/移除就判定为
                   「广告被拦截」并弹窗阻断播放。ytd-ad-slot-renderer 因此必须排除 #player-ads 内部。 */
                html[data-ns-ad-on] ytd-in-feed-ad-layout-renderer,
                html[data-ns-ad-on] ytd-promoted-sparkles-web-renderer,
                html[data-ns-ad-on] ytd-promoted-video-renderer,
                html[data-ns-ad-on] ytd-display-ad-renderer,
                html[data-ns-ad-on] ytd-search-pyv-renderer,
                html[data-ns-ad-on] #masthead-ad,
                html[data-ns-ad-on] ytd-merch-shelf-renderer,
                html[data-ns-ad-on] .yt-mealbar-promo-renderer {
                    display: none !important;
                }
                /* 单独一条：:not() 里用复合选择器属 Selectors L4，万一引擎不支持整条规则会被丢弃，
                   这样拆分可保证上面那批安全选择器不受牵连（失败方向是「广告照常显示」，不会误伤播放器）。 */
                html[data-ns-ad-on] ytd-ad-slot-renderer:not(#player-ads *) {
                    display: none !important;
                }

                /* ===== 「使用广告拦截器违反 YouTube 服务条款」这张墙 =====
                   为什么只隐藏不删除：这张墙由 Polymer 渲染，删掉节点会立刻被重建（删→重建→再删的死循环），
                   而且「节点消失」本身就是它判定「用户在用拦截器」的又一条依据。
                   display:none 既让用户看不见、又不触发重建——uBlock Origin 用的也正是这条 CSS。

                   墙出现时 YouTube 还会给 ytd-watch-flexy 打上 player-unavailable、把播放器整块藏掉，
                   于是「墙看不见了但画面还是黑的」。下面的解封规则挂在 html[data-ns-unblocked] 上，
                   只有脚本确认「当前确实是广告拦截墙」时才会打这个标记——真·不可播放的视频不受影响。 */
                ytd-enforcement-message-view-model {
                    display: none !important;
                }
                /* :has() 单独成条：万一某天引擎不认这个伪类，整条规则会被丢弃——
                   和上面 ytd-ad-slot-renderer 的处理同理，拆开才能保证基础选择器不受牵连。 */
                tp-yt-paper-dialog:has(ytd-enforcement-message-view-model),
                yt-confirm-dialog-renderer:has(ytd-enforcement-message-view-model),
                #player-error-message-container:has(ytd-enforcement-message-view-model) {
                    display: none !important;
                }
                /* ===== 错误屏静默窗（document-start 起生效，最多 6 秒）=====
                   播放器初始化时可能先按 ERROR 状态渲染一次错误屏，随后才被我们解封。
                   这段时间用 visibility 压住（不用 display，避免布局跳动），确认是真错误后由 JS 撤标记。 */
                html[data-ns-quiet] #player-error-message-container,
                html[data-ns-quiet] yt-playability-error-supported-renderers,
                html[data-ns-quiet] ytd-player .ytp-error {
                    visibility: hidden !important;
                }

                /* ===== 「有中断问题?」snackbar =====
                   这是 YouTube 专门发给「疑似广告拦截」用户的提示（点了会跳帮助页）。
                   uBlock Origin 的现行规则就是整条 toast 隐藏；这里先按结构兜一刀，
                   文案级的精确隐藏由 JS 的 隐藏中断提示() 负责（避免误伤普通「撤销」类提示）。 */
                #toast:has(> #text-container > yt-formatted-string#text.yt-notification-action-renderer),
                #toast:has(yt-notification-action-renderer),
                tp-yt-paper-toast:has(yt-notification-action-renderer),
                ytd-snackbar:has(yt-notification-action-renderer),
                yt-notification-action-renderer:has(a) {
                    display: none !important;
                }

                /* 解封成功后要顺手把「出了点问题」那层错误屏藏掉：它按旧状态渲染，不会自己消失，
                   实测视频已经在播、画面却被它盖着（声音有了、屏幕还是错误提示）。 */
                /* 最关键的一条：YouTube 处于错误态时会给 video 打上 visibility:hidden
                   （画面不渲染、声音照放）。错误屏被我们藏掉之后，这条规则还留着，
                   于是表现就是「有声音、没画面」——必须用 !important 压过去，inline style 也挡不住它。 */
                /* 控件条：解封后的会话里 YouTube 会把 .ytp-chrome-bottom 的 visibility/opacity 压低
                   （autohide 计时器在错误态被打成了「永不移除」），表现就是播放/音量/画质整条消失。
                   这里在「确实解封过」的前提下直接把控件条钉成常显——比没有控件好得多。 */
                html[data-ns-recovered] #movie_player .ytp-chrome-bottom,
                html[data-ns-recovered] #movie_player .ytp-chrome-top,
                html[data-ns-recovered] #movie_player .ytp-chrome-controls {
                    visibility: visible !important;
                    opacity: 1 !important;
                    pointer-events: auto !important;
                }
                html[data-ns-recovered] .html5-video-player video,
                html[data-ns-recovered] .html5-video-container,
                html[data-ns-recovered] #movie_player video,
                html[data-ns-recovered] video.html5-main-video {
                    visibility: visible !important;
                    display: block !important;
                    opacity: 1 !important;
                }
                html[data-ns-recovered] #player-error-message-container,
                html[data-ns-recovered] yt-playability-error-supported-renderers,
                html[data-ns-recovered] .ytp-error,
                html[data-ns-recovered] #error-screen {
                    display: none !important;
                }
                /* ===== 救援彻底失败时「说实话」（0.10.9）=====
                   阶梯救援全部失败后 JS 会撤掉 data-ns-quiet / data-ns-recovered，并打上 data-ns-giveup。
                   此时必须让 YouTube 自己的错误提示重新可见：否则用户面对的是一个永远沉默的黑框，
                   既不知道是网络、地区限制还是脚本的问题。这里只覆盖 visibility/opacity（display 交给
                   「撤掉那两个标记」去还原），避免把 YouTube 自己的 flex 布局压成 block。 */
                html[data-ns-giveup] #player-error-message-container,
                html[data-ns-giveup] yt-playability-error-supported-renderers,
                html[data-ns-giveup] ytd-player .ytp-error,
                html[data-ns-giveup] #error-screen {
                    visibility: visible !important;
                    opacity: 1 !important;
                }
                html[data-ns-unblocked] ytd-watch-flexy[player-unavailable] #player-container-outer,
                html[data-ns-unblocked] ytd-watch-flexy[player-unavailable] #player-container-inner,
                html[data-ns-unblocked] ytd-watch-flexy[player-unavailable] #player,
                html[data-ns-unblocked] ytd-watch-flexy[player-unavailable] #ytd-player {
                    display: block !important;
                    visibility: visible !important;
                }

                /* ===== 预测倒赞数据：比例条（样式与 return-youtube-dislike content-style.css 一致） ===== */
                /* 配色：点赞绿、倒赞红（比 RYD 默认的白/灰更直观） */
                #ryd-bar-container {
                    background: #cc0000; /* 倒赞红（外条=倒赞占比的底色） */
                    border-radius: 2px;
                }
                #ryd-bar {
                    background: #2dbe60; /* 点赞绿（内条=点赞占比的填充） */
                    border-radius: 2px;
                    transition: all 0.15s ease-in-out;
                }
                .ryd-tooltip {
                    display: block;
                    height: 2px;
                }
                .ryd-tooltip-old-design {
                    position: relative;
                    top: 9px;
                }
                .ryd-tooltip-new-design {
                    position: absolute;
                    bottom: -10px;
                }
                .ryd-tooltip-bar-container {
                    width: 100%;
                    height: 2px;
                    position: absolute;
                    padding-top: 6px;
                    padding-bottom: 12px;
                    top: -6px;
                }
                /* 让比例条在新版操作栏布局里可见（与 RYD 同款修复） */
                ytd-menu-renderer.ytd-watch-metadata { overflow-y: visible !important; }
                #top-level-buttons-computed { position: relative !important; }

                /* 倒赞文本容器（克隆自点赞按钮） */
                [data-ns-dislike-text] { font-weight: 500; }
            `;
            (document.head || document.documentElement).appendChild(样式);
            logOk('样式已注入');
        }

        // ===== 创建常驻统计面板（幂等，可安全重复调用） =====
        let 面板节点 = null;

        // ===== 面板拖动定位（持久化到 localStorage，刷新页面/重启浏览器后保留位置） =====
        const 位置存档键 = 'nextshield_adb_position_v1';

        function 加载面板位置() {
            try {
                const 存档 = JSON.parse(localStorage.getItem(位置存档键) || 'null');
                if (存档 && Number.isFinite(存档.left) && Number.isFinite(存档.top)) return 存档;
            } catch (e) { }
            return null;
        }

        function 保存面板位置(left, top) {
            try { localStorage.setItem(位置存档键, JSON.stringify({ left, top })); } catch (e) { }
        }

        // 把坐标限制在当前视口范围内（左右各保留 25px 边距，防止按钮紧贴屏幕边缘）
        const 面板边距 = 25;
        function 限制面板位置(节点, left, top) {
            const 宽 = 节点.offsetWidth || 220;
            const 高 = 节点.offsetHeight || 40;
            const 最大左 = Math.max(0, window.innerWidth - 宽 - 面板边距);
            const 最大上 = Math.max(0, window.innerHeight - 高);
            return {
                left: Math.min(Math.max(面板边距, left), 最大左),
                top: Math.min(Math.max(0, top), 最大上)
            };
        }

        // 把已保存的位置应用到面板上（没有保存过位置时，保持 CSS 默认的右下角，不做任何处理）
        function 应用面板位置(节点, 位置) {
            if (!节点 || !位置) return;
            const 安全位置 = 限制面板位置(节点, 位置.left, 位置.top);
            节点.style.left = 安全位置.left + 'px';
            节点.style.top = 安全位置.top + 'px';
            节点.style.right = 'auto';
            节点.style.bottom = 'auto';
            节点.dataset.位置已固定 = '1'; // 读到存档说明曾被拖动过，允许后续展开时持久化位置修正
        }

        // 绑定拖动：鼠标 / 触摸均支持。整个面板（包括展开的详情区背景、最小化后的小盾牌图标）
        // 都可以拖，但落在按钮 / 输入框 / 下拉框 / 开关上时不拦截，交给它们正常响应点击。
        // 只有真正发生了移动（超过 3px）才会被判定为「拖动」，单纯点击不受任何影响。
        function 绑定面板拖动(节点) {
            let 拖动中 = false;
            let 起始X = 0, 起始Y = 0, 起始Left = 0, 起始Top = 0;

            function 取指针坐标(e) {
                const 触点 = e.touches && e.touches[0];
                return { x: 触点 ? 触点.clientX : e.clientX, y: 触点 ? 触点.clientY : e.clientY };
            }

            function 是否可交互元素(目标) {
                return !!(目标.closest && 目标.closest('button, input, select, label.ns-toggle, .ns-actions, .ns-quality-mode'));
            }

            function 开始拖动(e) {
                if (是否可交互元素(e.target)) return; // 落在按钮/开关/下拉框上，不拦截
                拖动中 = true;
                delete 节点.dataset.拖动已移动;

                const 矩形 = 节点.getBoundingClientRect();
                起始Left = 矩形.left;
                起始Top = 矩形.top;
                const p = 取指针坐标(e);
                起始X = p.x;
                起始Y = p.y;

                document.addEventListener('mousemove', 拖动中处理, { passive: false });
                document.addEventListener('mouseup', 结束拖动);
                document.addEventListener('touchmove', 拖动中处理, { passive: false });
                document.addEventListener('touchend', 结束拖动);
            }

            function 拖动中处理(e) {
                if (!拖动中) return;
                const p = 取指针坐标(e);
                const dx = p.x - 起始X;
                const dy = p.y - 起始Y;

                if (!节点.dataset.拖动已移动 && (Math.abs(dx) > 3 || Math.abs(dy) > 3)) {
                    // 首次确认这是「拖动」而不是单击：此刻才切到 left/top 定位、加上拖动态样式
                    节点.dataset.拖动已移动 = '1';
                    节点.style.left = 起始Left + 'px';
                    节点.style.top = 起始Top + 'px';
                    节点.style.right = 'auto';
                    节点.style.bottom = 'auto';
                    节点.classList.add('ns-dragging');
                }
                if (!节点.dataset.拖动已移动) return;
                if (e.cancelable) e.preventDefault(); // 防止拖动时触发页面滚动 / 选中文字

                const 安全位置 = 限制面板位置(节点, 起始Left + dx, 起始Top + dy);
                节点.style.left = 安全位置.left + 'px';
                节点.style.top = 安全位置.top + 'px';
            }

            function 结束拖动() {
                if (!拖动中) return;
                拖动中 = false;
                document.removeEventListener('mousemove', 拖动中处理);
                document.removeEventListener('mouseup', 结束拖动);
                document.removeEventListener('touchmove', 拖动中处理);
                document.removeEventListener('touchend', 结束拖动);

                if (节点.dataset.拖动已移动) {
                    节点.classList.remove('ns-dragging');
                    节点.style.right = 'auto';
                    节点.style.bottom = 'auto';
                    节点.dataset.位置已固定 = '1'; // 标记已被用户拖动过，之后展开时的位置修正才允许持久化
                    保存面板位置(parseFloat(节点.style.left) || 0, parseFloat(节点.style.top) || 0);
                    logInfo('面板位置已保存:', 节点.style.left, 节点.style.top);
                }
            }

            节点.addEventListener('mousedown', (e) => { if (e.button === 0) 开始拖动(e); });
            节点.addEventListener('touchstart', 开始拖动, { passive: true });

            绑定窗口尺寸监听();
        }

        // 窗口尺寸变化（改变窗口大小、进入/退出影院模式等）时，把面板重新收回可视范围内。
        // 只在模块层挂一次：面板会因重复注入 / 页面重渲染而重建，若每次都 addEventListener
        // 就等于往 window 上不断堆监听器（旧监听持有的 节点 引用还会让废弃面板无法回收）。
        let 已挂窗口尺寸监听 = false;
        function 绑定窗口尺寸监听() {
            if (已挂窗口尺寸监听) return;
            已挂窗口尺寸监听 = true;
            window.addEventListener('resize', () => {
                const 当前 = 面板节点;
                if (!当前 || !当前.isConnected) return;
                if (!当前.style.left) return; // 从未拖动过，仍是 CSS 默认右下角定位，无需处理
                const 安全位置 = 限制面板位置(当前, parseFloat(当前.style.left), parseFloat(当前.style.top));
                当前.style.left = 安全位置.left + 'px';
                当前.style.top = 安全位置.top + 'px';
            });
        }

        function 创建统计面板() {
            if (!document.body) {
                logWarn('创建面板失败：document.body 尚未就绪');
                return false;
            }

            // 页面上已有面板就直接接管，绝不 remove 重建。
            // 为什么：脚本被装两遍时（例如 stable + beta 同时启用），两个实例各有自己的 面板节点 闭包引用。
            // A 建的面板在 B 眼里是「残留旧面板」，B 会拆掉重建；A 的兜底定时器发现自己的引用已脱离 DOM，
            // 又去拆 B 的……于是每 3 秒互相拆建一次，用户的展开状态、拖动位置每轮都被重置。
            const 已有面板 = document.querySelector('.nextshield-stats');
            if (已有面板) {
                if (面板节点 !== 已有面板) {
                    面板节点 = 已有面板;
                    logInfo('沿用页面上已存在的面板（避免重复注入时互相拆卸）');
                }
                return true;
            }

            面板节点 = null; // 上次的引用已脱离 DOM，且页面上也没有可用面板，重建

            面板节点 = document.createElement('div');
            面板节点.className = 'nextshield-stats';
            // 降级文本特意保留最关键的信息（已拦截总数 + 策略运行状态），
            // 这样即使 CSP 禁止 innerHTML，用户仍能从面板上看到脚本在工作。
            设置HTML(面板节点, `
                <div class="ns-header">
                    <span class="ns-shield">🛡️</span>
                    <span>已拦截</span>
                    <span class="ns-total">0</span>
                    <span class="ns-arrow"><svg viewBox="0 0 24 24"><polyline points="9 6 15 12 9 18"/></svg></span>
                </div>
                <div class="ns-body">
                <div class="ns-row ns-row-status"><span>📡 广告过滤策略</span><b class="ns-ad-count">未过滤</b></div>
                    <div class="ns-strategy">
                        <label class="ns-toggle">
                            <span class="ns-toggle-label">🚫 广告双层过滤 <b class="ns-count" data-count="广告过滤">0</b></span>
                            <input type="checkbox" class="ns-toggle-ad-filter">
                            <span class="ns-toggle-switch"></span>
                        </label>
                        <label class="ns-toggle">
                            <span class="ns-toggle-label">🛡️ 违规弹窗处理 <b class="ns-count" data-count="违规弹窗处理">0</b></span>
                            <input type="checkbox" class="ns-toggle-ad-popup">
                            <span class="ns-toggle-switch"></span>
                        </label>
                        <label class="ns-toggle">
                            <span class="ns-toggle-label">🔞 年龄限制绕过 <b class="ns-count" data-count="年龄限制绕过">0</b></span>
                            <input type="checkbox" class="ns-toggle-ad-age">
                            <span class="ns-toggle-switch"></span>
                        </label>
                    </div>
                    <div class="ns-toggles">
                        <label class="ns-toggle">
                            <span>🌐 统计信息汉化</span>
                            <input type="checkbox" class="ns-toggle-stats-i18n">
                            <span class="ns-toggle-switch"></span>
                        </label>
                        <label class="ns-toggle">
                            <span>📊 网速单位转换</span>
                            <input type="checkbox" class="ns-toggle-speed-conv">
                            <span class="ns-toggle-switch"></span>
                        </label>
                        <label class="ns-toggle">
                            <span>👎 预测倒赞数据</span>
                            <input type="checkbox" class="ns-toggle-dislike">
                            <span class="ns-toggle-switch"></span>
                        </label>
                        <label class="ns-toggle">
                            <span>📊 显示倒赞比例</span>
                            <input type="checkbox" class="ns-toggle-ratebar">
                            <span class="ns-toggle-switch"></span>
                        </label>
                        <label class="ns-toggle ns-toggle-select">
                            <span>🎬 自动切换画质</span>
                            <select class="ns-quality-mode">
                                <option value="best">最高</option>
                                <option value="1080p">1080p</option>
                                <option value="off">关闭</option>
                            </select>
                        </label>
                    </div>
                    <div class="ns-toggles">
                        <label class="ns-toggle">
                            <span>💬 气泡执行提示</span>
                            <input type="checkbox" class="ns-toggle-bubble">
                            <span class="ns-toggle-switch"></span>
                        </label>
                        <label class="ns-toggle">
                            <span>🧪 打印调试日志</span>
                            <input type="checkbox" class="ns-toggle-debug">
                            <span class="ns-toggle-switch"></span>
                        </label>
                    </div>
                    <div class="ns-actions">
                        <button class="ns-reset">重置统计</button>
                        <button class="ns-min">最小化</button>
                    </div>
                </div>
            `, '🛡️ 已拦截 0 ｜ 广告双层过滤运行中（CSP 限制：面板降级为纯文本）');
            document.body.appendChild(面板节点);

            // 绑定拖动 + 还原上次保存的位置（从未拖动过则保持 CSS 默认的右下角）
            绑定面板拖动(面板节点);
            应用面板位置(面板节点, 加载面板位置());

            // 降级渲染时下面这些子节点全都不存在，因此每处绑定都先判空再挂，
            // 保证「面板能显示」优先于「面板可交互」。（绑定逻辑见文件下方的 绑定面板结构）

            // 刷新「广告过滤策略」状态文字
            function 刷新广告策略状态() {
                if (!面板节点) return;
                const 状态节点 = 面板节点.querySelector('.ns-ad-count');
                if (!状态节点) return;
                const 已开启数 = 策略键表.reduce((n, k) => n + (选项[k] ? 1 : 0), 0);
                if (已开启数 === 0) {
                    状态节点.textContent = '关闭';
                } else {
                    状态节点.textContent = '运行中';
                }
            }

            // 全部交互绑定集中在这里（头部点击 / 重置 / 最小化 / 各功能开关）
            function 绑定面板结构() {
                // 通用复选绑定：选择器取不到节点就直接跳过，省掉十几处重复判空
                function 绑定复选(选择器, 读取, 写入) {
                    const 复选框 = 面板节点 && 面板节点.querySelector(选择器);
                    if (!复选框) return;
                    复选框.checked = !!读取();
                    复选框.addEventListener('change', () => 写入(复选框.checked));
                }

                // 点击头部：展开 / 收起详情
                const 头部节点 = 面板节点.querySelector('.ns-header');
                if (头部节点) 头部节点.addEventListener('click', () => {
                    if (面板节点.dataset.拖动已移动) { delete 面板节点.dataset.拖动已移动; return; } // 刚拖动完，不触发展开/收起
                    面板节点.classList.remove('ns-dots');
                    const 当前已展开 = 面板节点.classList.contains('ns-expanded');
                    if (!当前已展开) {
                        // 即将展开：先确保 left/top 定位生效（清除 right/bottom 防止过度约束导致拉伸到视口外）
                        if (!面板节点.style.left) {
                            const 矩形 = 面板节点.getBoundingClientRect();
                            面板节点.style.left = 矩形.left + 'px';
                            面板节点.style.top = 矩形.top + 'px';
                        }
                        面板节点.style.right = 'auto';
                        面板节点.style.bottom = 'auto';

                        // 先量 body 宽度（display:none 时强制可见但脱离文档流，不影响渲染）
                        const body = 面板节点.querySelector('.ns-body');
                        let body宽 = 0;
                        if (body) {
                            try {
                                body.style.display = 'block';
                                body.style.visibility = 'hidden';
                                body.style.position = 'absolute';
                                body宽 = body.offsetWidth;
                            } finally {
                                body.style.display = '';
                                body.style.visibility = '';
                                body.style.position = '';
                            }
                        }

                        // 用 body 宽度计算：向左挪到刚好留出右边距
                        const 当前Left = parseFloat(面板节点.style.left);
                        const 目标右边 = window.innerWidth - 面板边距;
                        let 新Left = Math.max(面板边距, 目标右边 - body宽);
                        if (Number.isFinite(当前Left) && 新Left >= 当前Left) 新Left = 当前Left; // 不需要动就不动（NaN 时跳过保护，按计算值左移）
                        面板节点.style.left = 新Left + 'px';

                        // 展开
                        面板节点.classList.add('ns-expanded');

                        // 底部溢出修正
                        const 展开后矩形 = 面板节点.getBoundingClientRect();
                        let 新Top = parseFloat(面板节点.style.top);
                        if (展开后矩形.bottom > window.innerHeight) {
                            新Top = Math.max(0, (Number.isFinite(新Top) ? 新Top : 展开后矩形.top) - (展开后矩形.bottom - window.innerHeight) - 10);
                            面板节点.style.top = 新Top + 'px';
                        }
                        // 仅当用户曾经拖动过面板时，才把展开时的临时视觉修正持久化；
                        // 否则保持 CSS 默认右下角语义（未拖动 → 不落盘）
                        if (面板节点.dataset.位置已固定) {
                            保存面板位置(新Left, Number.isFinite(新Top) ? 新Top : 0);
                        }
                    } else {
                        面板节点.classList.remove('ns-expanded');
                    }
                });

                // 重置计数
                const 重置按钮 = 面板节点.querySelector('.ns-reset');
                if (重置按钮) 重置按钮.addEventListener('click', (e) => {
                    e.stopPropagation();
                    策略键表.forEach(k => { 统计[k] = 0; });
                    保存统计();
                    刷新面板();
                    logInfo('统计已重置');
                });
                // 最小化为小圆点
                const 最小按钮 = 面板节点.querySelector('.ns-min');
                if (最小按钮) 最小按钮.addEventListener('click', (e) => {
                    e.stopPropagation();
                    面板节点.classList.remove('ns-expanded');
                    面板节点.classList.add('ns-dots');
                });
                // 最小化状态下点击小圆点恢复
                面板节点.addEventListener('click', () => {
                    if (面板节点.dataset.拖动已移动) { delete 面板节点.dataset.拖动已移动; return; } // 刚拖动完，不触发恢复
                    if (面板节点.classList.contains('ns-dots')) {
                        面板节点.classList.remove('ns-dots');
                    }
                });

                // ---- 3 个广告过滤开关：统一绑定 ----
                // 每个 class → 对应 选项 key 的映射表；切换时写选项、落盘、同步网络层开关与观察器、
                // 刷新状态文字、打日志。
                const 广告开关映射表 = [
                    { cls: '.ns-toggle-ad-filter', key: '广告过滤' },
                    { cls: '.ns-toggle-ad-popup', key: '违规弹窗处理' },
                    { cls: '.ns-toggle-ad-age', key: '年龄限制绕过' }
                ];
                广告开关映射表.forEach(({ cls, key }) => {
                    绑定复选(cls, () => 选项[key], (开) => {
                        选项[key] = 开;
                        保存选项();
                        同步广告过滤状态();
                        刷新广告策略状态();
                        logInfo(key + '开关 →', 开 ? '开' : '关');
                    });
                });

                // 功能开关：气泡执行提示
                绑定复选('.ns-toggle-bubble', () => 选项.气泡执行提示, (开) => {
                    选项.气泡执行提示 = 开;
                    保存选项();
                    logInfo('气泡执行提示开关 →', 开 ? '开' : '关');
                });
                // 功能开关：自动切换画质（下拉框，形态与复选不同，单独处理）
                const 画质模式选择框 = 面板节点.querySelector('.ns-quality-mode');
                if (画质模式选择框) {
                    画质模式选择框.value = 选项.自动画质模式;
                    画质模式选择框.addEventListener('change', () => {
                        选项.自动画质模式 = 画质模式选择框.value;
                        保存选项();
                        画质已提升 = false;
                        logInfo('自动切换画质模式 →', 选项.自动画质模式);
                        提升视频画质();
                    });
                }
                // 功能开关：统计信息汉化
                绑定复选('.ns-toggle-stats-i18n', () => 选项.统计信息汉化, (开) => {
                    选项.统计信息汉化 = 开;
                    保存选项();
                    logInfo('统计信息汉化开关 →', 开 ? '开' : '关');
                    扫描统计信息面板(); // 立即应用一次（关闭时新打开的面板不再汉化）
                });
                // 功能开关：网速单位转换
                绑定复选('.ns-toggle-speed-conv', () => 选项.网速单位转换, (开) => {
                    选项.网速单位转换 = 开;
                    保存选项();
                    logInfo('网速单位转换开关 →', 开 ? '开' : '关');
                    扫描统计信息面板(); // 立即应用/撤销一次
                });
                // 功能开关：预测倒赞数据
                绑定复选('.ns-toggle-dislike', () => 选项.预测倒赞数据, (开) => {
                    选项.预测倒赞数据 = 开;
                    保存选项();
                    logInfo('预测倒赞数据开关 →', 开 ? '开' : '关');
                    if (开) {
                        处理预测倒赞(); // 立即拉取一次并注入
                    } else {
                        清除倒赞注入(); // 关闭时移除已注入的倒赞文本与比例条
                    }
                });
                // 功能开关：倒赞比例条
                绑定复选('.ns-toggle-ratebar', () => 选项.倒赞比例条, (开) => {
                    选项.倒赞比例条 = 开;
                    保存选项();
                    logInfo('倒赞比例条开关 →', 开 ? '开' : '关');
                    if (!开) 移除倒赞比例条();
                    else if (选项.预测倒赞数据) 处理预测倒赞();
                });
                // 功能开关：调试模式
                绑定复选('.ns-toggle-debug', () => 选项.调试模式, (开) => {
                    选项.调试模式 = 开;
                    调试模式启用 = 开;
                    保存选项();
                    logOk('调试模式 →', 开 ? '开' : '关');
                    if (开) {
                        console.log(日志标签, 样式信息, '调试模式已开启，后续诊断日志会输出');
                    }
                });
                // 点击 toggle 本身不应触发展开/收起
                面板节点.querySelectorAll('.ns-toggle').forEach(标签 => {
                    标签.addEventListener('click', e => e.stopPropagation());
                });
            }

            // 结构就绪后再挂交互：降级形态下这里每个 querySelector 都会返回 null，逐处判空跳过
            绑定面板结构();

            刷新广告策略状态();

            刷新面板();
            requestAnimationFrame(() => 面板节点.classList.add('ns-ready')); // 入场动画
            logOk('✅ 统计面板已创建并挂到 body');
            return true;
        }

        // 刷新面板：头部总数 + 每个策略开关左侧的计数徽标
        function 刷新面板() {
            if (!面板节点) return;
            const 总数节点 = 面板节点.querySelector('.ns-total');
            if (总数节点) 总数节点.textContent = 统计总数();
            策略键表.forEach(key => {
                const 计数节点 = 面板节点.querySelector(`[data-count="${key}"]`);
                if (!计数节点) return;
                const n = 统计[key] || 0;
                计数节点.textContent = n;
                计数节点.toggleAttribute('data-zero', n === 0);
            });
        }

        // 记录一次策略执行：累加该策略计数、写入存档、刷新面板、触发脉冲动画
        function 记录拦截(策略key, 数量 = 1) {
            if (统计[策略key] === undefined) return; // 未知策略，忽略
            统计[策略key] += 数量;
            保存统计();
            刷新面板();
            logOk(`🎯 拦截 +${数量}（${策略key}）→ 累计 ${统计总数()}`);
            if (面板节点) {
                面板节点.classList.remove('ns-bump');
                void 面板节点.offsetWidth; // 强制重排，以重启动画
                面板节点.classList.add('ns-bump');
            }
        }

        // ===== 浮动事件通知（带冷却防刷屏） =====
        // 类型：'ad-blocked' 拦截 / 'success' 成功 / 'info' 信息 / 'warning' 警告
        function 显示通知(消息, 类型 = 'info', 持续时长 = 3000) {
            if (!选项.气泡执行提示) return; // 用户在面板里关掉了气泡执行提示，不再弹出
            const 容器挂载点 = document.body || document.documentElement;
            if (!容器挂载点) return;
            // 冷却：同样的通知在 1.5 秒内只弹一次，避免被观察器/定时器/递归三重触发刷屏
            const 冷却键 = 类型 + '|' + 消息;
            const 上次时间 = 最近通知记录.get(冷却键) || 0;
            if (Date.now() - 上次时间 < 1500) return;
            最近通知记录.set(冷却键, Date.now());

            let 通知堆栈 = document.querySelector('.nextshield-notification-stack');
            if (!通知堆栈) {
                通知堆栈 = document.createElement('div');
                通知堆栈.className = 'nextshield-notification-stack';
                容器挂载点.appendChild(通知堆栈);
            }

            const 通知 = document.createElement('div');
            通知.className = `nextshield-notification ${类型}`;
            const 图标表 = { 'ad-blocked': '🚫', 'success': '✅', 'info': 'ℹ️', 'warning': '⚠️' };
            const 图标 = 图标表[类型] || 图标表.info;
            // 降级文本就是消息本身（带图标），CSP 拦下 innerHTML 时通知依然能正常显示
            设置HTML(通知, `
                <span class="notification-icon">${图标}</span>${消息}
                <div class="notification-progress"></div>
            `, `${图标} ${消息}`);
            通知堆栈.appendChild(通知);

            setTimeout(() => 通知.classList.add('show'), 50);
            setTimeout(() => {
                通知.classList.remove('show');
                setTimeout(() => 通知.remove(), 400);
            }, 持续时长);
        }

        // ===== 提升视频画质（最优 / 1080P 限幅） =====
        function 提升视频画质() {
            if (选项.自动画质模式 === 'off') return; // 用户在面板里关掉了自动切换画质，不再自动切换
            if (画质已提升) return;

            const 播放器 = document.querySelector('#movie_player');
            if (!播放器 || !播放器.getAvailableQualityLevels) return;

            const 可用画质 = 播放器.getAvailableQualityLevels();
            if (!可用画质 || 可用画质.length === 0) return;

            画质已提升 = true;

            // 画质从高到低优先级；1080P 模式把上限卡在 hd1080
            const 画质优先级 = 选项.自动画质模式 === '1080p'
                ? ['hd1080', 'hd720', 'large', 'medium', 'small']
                : ['hd2160', 'hd1440', 'hd1080', 'hd720', 'large', 'medium', 'small'];
            const 选定画质 = 画质优先级.find(画质 => 可用画质.includes(画质));

            if (选定画质) {
                播放器.setPlaybackQualityRange(选定画质);
                显示通知(`已切换至 ${选定画质} 画质`, 'success');
                logInfo('画质已切换至', 选定画质);
            } else {
                显示通知('当前无可用的更高画质', 'info');
            }
            // 注：YouTube 的 getAvailableQualityLevels 只返回 hd1080/hd720 这类标签，
            //     不暴露帧率，因此无法通过该 API 选 60fps，故不再尝试。
        }

        function 播放器处于广告状态(播放器) {
            return !!播放器 && 播放器广告类名.some(类名 => 播放器.classList.contains(类名));
        }

        function 绑定播放器广告观察器() {
            if (!视频广告处理启用()) {
                if (播放器观察器) {
                    播放器观察器.disconnect();
                    播放器观察器 = null;
                }
                已绑定播放器 = null;
                return false;
            }

            const 播放器 = document.querySelector('#movie_player') || document.querySelector('.html5-video-player');
            if (!播放器) return false;

            if (已绑定播放器 === 播放器 && 播放器观察器) return true;

            if (播放器观察器) {
                播放器观察器.disconnect();
                播放器观察器 = null;
            }

            已绑定播放器 = 播放器;
            播放器观察器 = new MutationObserver(() => {
                // class 加上/移除都回调一次：加上是「广告出现了」，移除是「广告结束了」，
                // 两种情况都要走一遍诊断（现在只记日志，不再干预播放器）
                处理视频广告();
            });
            播放器观察器.observe(播放器, { attributes: true, attributeFilter: ['class'] });

            if (播放器处于广告状态(播放器)) 处理视频广告();

            logOk('播放器广告观察器已绑定');
            return true;
        }

        // 视频广告处理：现在只做诊断，不再改动 DOM / 音量 / 播放状态。
        // 为什么保留：网络层剥离万一漏了某个接口，这里能把「有残留广告」这件事报出来；
        // 但绝不能再帮播放器「跳过」——任何 DOM 干预都会被反广告拦截探针读到，
        // 那正是旧版被检测、被弹「违反服务条款」并阻断播放的直接原因。
        function 处理视频广告() {
            const 播放器 = 已绑定播放器 || document.querySelector('#movie_player') || document.querySelector('.html5-video-player');
            if (播放器) 绑定播放器广告观察器();
            if (!播放器处于广告状态(播放器)) return;

            const 广告类名 = Array.from(播放器.classList).filter(function (c) { return c.indexOf('ad') !== -1; }).join(',');
            logWarn('[处理视频广告] 检测到残留广告状态（网络层未命中）| classList=' + 广告类名);
            显示通知('检测到残留广告（网络层未命中）', 'warning'); // 通知自带 1.5s 冷却，不会刷屏
        }

        // ===== 统计信息面板优化：汉化 + 网速单位转换 =====
        // 「详细统计信息」面板（.html5-video-info-panel）出现时：
        //   1. 将主要术语汉化（仅当「统计信息汉化」开关开启）
        //   2. 在「连接速度」后追加 MB/s 显示（仅当「网速单位转换」开关开启）
        //   3. 监听网速数值变化，实时刷新 MB/s
        const 转换显示ID = 'nextshield-speed-mbps-display';
        const 转换显示色 = '#42a5f5'; // Material Design Blue

        const 统计面板汉化字典 = {
            'Video ID / sCPN': '视频 ID / 会话标识',
            'Viewport / Frames': '视窗口 / 丢帧统计',
            'Current / Optimal Res': '当前 / 最佳分辨率',
            'Volume / Normalized': '音量 / 响度标准化',
            'Codecs': '视频 / 音频编码格式',
            'Color': '色彩特性',
            'Connection Speed': '连接速度',
            'Network Activity': '网络活动',
            'Buffer Health': '缓冲时长',
            'Live Latency': '直播延迟',
            'Live Mode': '直播模式',
            'Mystery Text': '开发调试参数', // YouTube 工程师留下的彩蛋
            'Date': '日期',
            'Audio / Video': '音频 / 视频',
            'Protected': '受保护内容'
        };

        // 把 Kbps 字符串转成 MB/s 字符串（Kbps ÷ 8 ÷ 1024）
        function 转换Kbps为MBps(kbps字符串) {
            const kbps = parseInt(kbps字符串.replace(/[^0-9]/g, ''), 10);
            if (isNaN(kbps)) return null;
            return (kbps / 8 / 1024).toFixed(2);
        }

        // 在「连接速度」数值后追加 / 更新 MB/s 显示；关闭开关时移除已添加的显示元素
        function 更新网速显示(数值节点) {
            if (!数值节点) return;
            if (!选项.网速单位转换) {
                const 旧显示 = document.getElementById(转换显示ID);
                if (旧显示) 旧显示.remove();
                return;
            }

            const 原文本 = 数值节点.textContent;
            if (!/\d/.test(原文本)) return;

            const mbps值 = 转换Kbps为MBps(原文本);
            if (mbps值 === null) return;

            let 显示元素 = document.getElementById(转换显示ID);
            if (!显示元素) {
                显示元素 = document.createElement('span');
                显示元素.id = 转换显示ID;
                显示元素.style.marginLeft = '8px';
                显示元素.style.color = 转换显示色;
                显示元素.style.fontWeight = 'bold';
                显示元素.style.whiteSpace = 'nowrap';
                // 挂到「连接速度」那一行（数值节点的祖父级）
                if (数值节点.parentElement && 数值节点.parentElement.parentElement) {
                    数值节点.parentElement.parentElement.appendChild(显示元素);
                }
            }
            显示元素.textContent = `${mbps值} MB/s`;
        }

        // 汉化面板：用 TreeWalker 高效遍历文本节点，命中字典则替换
        function 汉化统计面板(面板节点) {
            if (!选项.统计信息汉化) return;
            const walker = document.createTreeWalker(面板节点, NodeFilter.SHOW_TEXT, null, false);
            let node;
            while (node = walker.nextNode()) {
                const 文本 = node.nodeValue.trim();
                for (const [英文, 中文] of Object.entries(统计面板汉化字典)) {
                    // Label 和 Value 通常是分开的节点，用全等 / 前缀匹配防止误伤数值
                    if (文本 === 英文 || 文本.startsWith(英文 + ' ')) {
                        node.nodeValue = node.nodeValue.replace(英文, 中文);
                        break;
                    }
                }
            }
        }

        // 已处理过的面板集合，避免对同一面板重复绑定 MutationObserver
        const 已处理面板 = new WeakSet();

        // 处理单个统计面板：汉化 + 网速转换 + 绑定观察者
        function 处理统计面板(面板节点) {
            // 1. 汉化
            汉化统计面板(面板节点);

            // 2. 定位「连接速度 / Connection Speed」行（兼容已汉化状态）
            const xpath = ".//div[contains(text(), 'Connection Speed') or contains(text(), '连接速度')]";
            const 标签节点 = document.evaluate(xpath, 面板节点, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue;
            if (标签节点 && 标签节点.nextElementSibling) {
                const 数值节点 = 标签节点.nextElementSibling.querySelector('span:nth-child(2)')
                    || 标签节点.nextElementSibling.querySelector('span');
                if (数值节点) {
                    更新网速显示(数值节点);
                    // 仅在每个面板上绑定一次观察者，监听网速数值变化
                    if (!已处理面板.has(面板节点)) {
                        已处理面板.add(面板节点);
                        const 观察器 = new MutationObserver(() => 更新网速显示(数值节点));
                        观察器.observe(数值节点, { characterData: true, childList: true, subtree: true });
                    }
                }
            }
        }

        // 扫描页面上所有统计面板并处理（关闭开关时也会撤销已添加的 MB/s 显示）
        function 扫描统计信息面板() {
            document.querySelectorAll('.html5-video-info-panel').forEach(处理统计面板);
        }

        // ===== 预测倒赞数据（参考 Anarios/return-youtube-dislike 实现） =====
        // YouTube 自 2021 年底起默认隐藏倒赞数。本模块调用 RYD 公共 API
        //   GET https://returnyoutubedislikeapi.com/votes?videoId=<ID>&likeCount=<点赞数>
        // 拿到 dislikes（API 依据扩展用户上报 + 早期抓取数据预测/还原），再把它注入到
        // 倒赞按钮旁，行为与官方 return-youtube-dislike 扩展一致。
        //
        // 注入策略与 RYD 完全一致：
        //   - 新版倒赞按钮默认只有图标、没有文本容器 → 克隆点赞按钮的文本容器模板插入；
        //   - 操作栏宽窄两种尺寸（segmented-buttons），需把按钮形态从「图标」改为「图标+文字」；
        //   - 在操作栏下方再插一条赞/倒赞比例条（可由「倒赞比例条」开关单独控制）。
        const RYD_API基础 = 'https://returnyoutubedislikeapi.com';
        const 倒赞文本标记 = 'data-ns-dislike-text'; // 标记我们注入的倒赞文本容器
        const 比例条标记 = 'data-ns-ratebar'; // 标记我们注入的比例条
        const 倒赞缓存 = new Map(); // 视频ID → { dislikes, likes, rating, fetchedAt }
        let 倒赞当前视频ID = null;
        let 倒赞拉取中ID = null; // 正在发起请求的视频ID，防止并发重复请求
        let 倒赞拉取定时器 = null;
        let 倒赞注入观察器 = null;

        // 千分位格式化：与 RYD 一致，按当前语言用 Intl 格式化整数
        function 格式化数字(数值) {
            return new Intl.NumberFormat(navigator.language || 'en').format(数值);
        }

        // 从 URL 里提取视频 ID（兼容 watch、embed、shorts）
        function 提取视频ID() {
            try {
                const url = new URL(location.href);
                if (url.searchParams.get('v')) return url.searchParams.get('v');
                const m = url.pathname.match(/\/(?:embed|shorts|live)\/([\w-]{6,})/);
                if (m) return m[1];
            } catch (e) { }
            return null;
        }

        function 是否Shorts() {
            return location.pathname.startsWith('/shorts');
        }

        // ===== 选择器（完全沿用 RYD 4.x 的 DEFAULT_SELECTORS） =====
        // RYD 把所有选择器集中在 state.js 的 DEFAULT_SELECTORS 里，YouTube 改版时只改这一处。
        // 这里复制其桌面端核心选择器，保证与官方扩展命中同一批节点。
        const 倒赞选择器表 = {
            操作栏: '#top-level-buttons-computed, #top-level-buttons',
            点赞按钮: [
                '#top-level-buttons-computed like-button-view-model', // 限定在操作栏内，避免匹配全屏内隐藏元素
                '#segmented-like-button',
                'like-button-view-model'
            ],
            倒赞按钮: [
                '#top-level-buttons-computed dislike-button-view-model', // 限定在操作栏内，避免匹配全屏内隐藏元素
                '#segmented-dislike-button',
                'dislike-button-view-model'
            ],
            原生按钮: 'button',
            // 文字容器模板：点赞按钮里承载点赞数的节点，克隆给倒赞按钮
            文本模板: [
                '.yt-spec-button-shape-next__button-text-content',
                '.ytSpecButtonShapeNextButtonTextContent',
                'button > div[class*="cbox"]'
            ],
            文本模板父: [
                'div > span[role="text"]',
                'button > div.yt-spec-button-shape-next__button-text-content > span[role="text"]'
            ],
            // 形态切换：移除「纯图标」类，加上「图标前置」类，让文字得以显示
            图标按钮类: ['yt-spec-button-shape-next--icon-button', 'ytSpecButtonShapeNextIconButton', 'ytSpecButtonShapeNextOverrideSmallSizeIcon'],
            图标前置类: ['yt-spec-button-shape-next--icon-leading', 'ytSpecButtonShapeNextIconLeading'],
            点赞数节点: ['yt-formatted-string#text', 'button']
        };

        // 多选择器容错查询：依次尝试列表里的选择器，返回第一个命中节点
        function 多选查询(选择器列表, 父节点) {
            const 根 = 父节点 || document;
            for (const 选择器 of 选择器列表) {
                try {
                    const 节点 = 根.querySelector(选择器);
                    if (节点) return 节点;
                } catch (e) { /* 选择器语法异常时跳过 */ }
            }
            return null;
        }

        function 获取操作栏() {
            return document.querySelector(倒赞选择器表.操作栏);
        }

        function 获取点赞按钮() {
            return 多选查询(倒赞选择器表.点赞按钮);
        }

        function 获取倒赞按钮() {
            return 多选查询(倒赞选择器表.倒赞按钮);
        }

        // 按钮（容器）内部真正的 <button> 元素，文字要插到这里面
        function 获取原生按钮(按钮容器) {
            if (!按钮容器) return null;
            return 按钮容器.querySelector(倒赞选择器表.原生按钮);
        }

        // 取文字容器模板（点赞按钮里的文本节点），克隆给倒赞用
        function 获取文本模板(点赞按钮) {
            if (!点赞按钮) return null;
            let 模板 = 多选查询(倒赞选择器表.文本模板, 点赞按钮);
            if (模板) return 模板;
            const 父 = 多选查询(倒赞选择器表.文本模板父, 点赞按钮);
            return 父 ? 父.parentNode : null;
        }

        // 在倒赞按钮内查找我们已注入的文本节点（用 data 属性标记，避免与点赞文本混淆）
        // 只在原生 <button> 内查找，不在容器上兜底（容器兜底会导致注入到错误位置时仍误判为"已注入"）
        function 获取倒赞文本节点(倒赞按钮) {
            if (!倒赞按钮) return null;
            const 原生按钮 = 获取原生按钮(倒赞按钮);
            if (!原生按钮) return null;
            return 原生按钮.querySelector('[' + 倒赞文本标记 + ']');
        }

        // 读取当前页面的点赞数：优先从点赞按钮 aria-label 解析（RYD 的做法，比 textContent 准确）
        function 读取点赞数() {
            const 点赞按钮 = 获取点赞按钮();
            if (!点赞按钮) return 0;
            const 原生 = 获取原生按钮(点赞按钮) || 点赞按钮;
            const 标签 = 原生.getAttribute('aria-label') || '';
            // aria-label 形如 "点赞 1.2万 次" / "1,234 likes"
            const 纯数字 = 标签.replace(/[^\dKkMmBb万亿億.]/g, ' ').trim();
            const 简写 = 解析点赞简写(纯数字.split(/\s+/).pop() || 标签);
            if (简写 > 0) return 简写;
            // 兜底：从可见文本解析
            const 模板 = 获取文本模板(点赞按钮);
            return 解析点赞简写((模板?.textContent || '').trim());
        }

        // 把 "1.2K"、"3.4M"、"1.5万"、"1.2億" 这类简写解析为整数
        function 解析点赞简写(文本) {
            if (!文本) return 0;
            const 匹配 = String(文本).match(/([\d.,]+)\s*([KMB万億亿]?)/i);
            if (!匹配) return parseInt(String(文本).replace(/[^\d]/g, ''), 10) || 0;
            const 基数 = parseFloat(匹配[1].replace(/,/g, ''));
            if (isNaN(基数)) return 0;
            const 后缀 = 匹配[2].toLowerCase();
            if (后缀 === 'k') return Math.round(基数 * 1e3);
            if (后缀 === 'm') return Math.round(基数 * 1e6);
            if (后缀 === 'b') return Math.round(基数 * 1e9);
            if (后缀 === '万') return Math.round(基数 * 1e4);
            if (后缀 === '亿' || 后缀 === '億') return Math.round(基数 * 1e8);
            return Math.round(基数);
        }

        // 调用 RYD API，返回 { dislikes, likes, rating, viewCount } 或 null（失败）
        async function 拉取倒赞数据(视频ID) {
            if (!视频ID) return null;
            const 缓存 = 倒赞缓存.get(视频ID);
            // 10 分钟内复用缓存，减少对 RYD 服务器的请求压力
            if (缓存 && Date.now() - 缓存.fetchedAt < 10 * 60 * 1000) {
                logInfo('命中倒赞缓存:', 视频ID, 缓存);
                return 缓存;
            }
            try {
                const 点赞数 = 读取点赞数() || 0;
                const 请求地址 = `${RYD_API基础}/votes?videoId=${encodeURIComponent(视频ID)}&likeCount=${点赞数}`;
                logInfo('请求 RYD API:', 请求地址);
                const 响应 = await fetch(请求地址, { method: 'GET' });
                if (!响应.ok) throw new Error('HTTP ' + 响应.status);
                const 数据 = await 响应.json();
                if (typeof 数据.dislikes !== 'number') throw new Error('返回缺少 dislikes');
                const 结果 = {
                    dislikes: 数据.dislikes,
                    likes: typeof 数据.likes === 'number' ? 数据.likes : 0,
                    rating: 数据.rating || null,
                    fetchedAt: Date.now()
                };
                倒赞缓存.set(视频ID, 结果);
                logInfo('RYD 返回:', 视频ID, 结果);
                return 结果;
            } catch (错误) {
                logWarn('RYD API 请求失败:', 视频ID, 错误.message);
                // 失败也记一条短缓存，避免高频重试
                if (!倒赞缓存.has(视频ID)) 倒赞缓存.set(视频ID, { 失败: true, fetchedAt: Date.now() });
                return null;
            }
        }

        // 多选择器版本的等待节点
        function 等待多选(选择器列表, timeout = 5000) {
            return new Promise((resolve) => {
                const 已存在 = 多选查询(选择器列表);
                if (已存在) return resolve(已存在);
                const 观察器 = new MutationObserver(() => {
                    const 节点 = 多选查询(选择器列表);
                    if (节点) { 观察器.disconnect(); resolve(节点); }
                });
                观察器.observe(document.body, { childList: true, subtree: true });
                setTimeout(() => { 观察器.disconnect(); resolve(null); }, timeout);
            });
        }

        // 把倒赞按钮从「纯图标」改造成「图标+文字」，文字容器克隆自点赞按钮（与 RYD createDislikeTextContainer 同源）
        // 兜底：首次加载时点赞按钮的文字模板可能尚未渲染，此时手动创建与 YouTube 新版一致的文字容器
        // 关键策略：用 inline !important 样式强制文字可见，避免依赖 class 切换（YouTube Lit 框架会回退 class）
        function 创建倒赞文本容器(点赞按钮, 倒赞按钮) {
            if (!点赞按钮 || !倒赞按钮) return null;
            let 模板 = 获取文本模板(点赞按钮);
            let 克隆;

            if (模板) {
                克隆 = 模板.cloneNode(true);
                克隆.setAttribute(倒赞文本标记, '');
                克隆.textContent = '';
            } else {
                克隆 = document.createElement('div');
                克隆.className = 'ytSpecButtonShapeNextButtonTextContent ytSpecButtonShapeNextElevatedContent';
                克隆.setAttribute(倒赞文本标记, '');
            }

            // 用 inline !important 强制可见，不依赖按钮 class 模式
            // YouTube Lit 框架 hydration 期间可能频繁将按钮从 IconLeading 回退到 IconButton，
            // 仅靠 class 切换不可靠；inline style 最高优先级，确保文字始终渲染。
            克隆.style.setProperty('display', 'flex', 'important');
            克隆.style.setProperty('align-items', 'center', 'important');
            克隆.style.setProperty('height', '100%', 'important');
            克隆.style.setProperty('padding', '0 4px', 'important');
            克隆.style.setProperty('font-size', '14px', 'important');
            克隆.style.setProperty('font-weight', '500', 'important');

            const 原生按钮 = 获取原生按钮(倒赞按钮);
            if (!原生按钮) return null;

            // 插入到 SVG 图标之后、touch-feedback 之前（比 appendChild 更稳定）
            const 反馈区 = 原生按钮.querySelector('yt-touch-feedback-shape');
            if (反馈区) {
                原生按钮.insertBefore(克隆, 反馈区);
            } else {
                原生按钮.appendChild(克隆);
            }

            // 形态切换（best-effort，不做硬依赖）
            更新倒赞按钮形状(原生按钮);
            return 克隆;
        }

        // RYD updateDislikeButtonShape：用类名增删改变按钮形态（不是改 attribute）
        function 更新倒赞按钮形状(按钮) {
            if (!按钮) return;
            for (const 类名 of 倒赞选择器表.图标按钮类) 按钮.classList.remove(类名);
            for (const 类名 of 倒赞选择器表.图标前置类) 按钮.classList.add(类名);
        }

        // 还原按钮形态（关闭功能时调用）
        function 还原倒赞按钮形状(按钮) {
            if (!按钮) return;
            for (const 类名 of 倒赞选择器表.图标前置类) 按钮.classList.remove(类名);
            for (const 类名 of 倒赞选择器表.图标按钮类) 按钮.classList.add(类名);
        }

        // 创建比例条（结构与 id 与 RYD bar.js 完全一致，复用其 content-style.css 样式）
        // 注意：必须用 createElement 构建，不能用 insertAdjacentHTML——
        //       YouTube 启用了 CSP「require-trusted-types-for 'script'」，原始字符串赋给
        //       insertAdjacentHTML 会被 Trusted Types 拦截并抛错。
        function 创建比例条(点赞数, 倒赞数) {
            const 点赞按钮 = 获取点赞按钮();
            const 倒赞按钮 = 获取倒赞按钮();
            // 比例条宽度 = 点赞按钮宽 + 倒赞按钮宽
            let 宽度px = 100;
            try {
                if (点赞按钮 && 倒赞按钮) {
                    宽度px = parseFloat(window.getComputedStyle(点赞按钮).width)
                        + parseFloat(window.getComputedStyle(倒赞按钮).width);
                }
            } catch (e) { }
            const 总数 = 点赞数 + 倒赞数;
            const 点赞比 = 总数 > 0 ? (点赞数 / 总数) * 100 : 50;
            const 倒赞比 = 总数 > 0 ? (倒赞数 / 总数) * 100 : 50;
            const 提示文本 = 格式比例提示(点赞数, 倒赞数, 点赞比, 倒赞比);

            let 容器 = document.querySelector('[' + 比例条标记 + ']');
            if (容器) {
                // 已存在则更新宽度、比例与悬停提示
                容器.style.width = 宽度px + 'px';
                const 条 = 容器.querySelector('#ryd-bar');
                if (条) 条.style.width = 点赞比.toFixed(2) + '%';
                const 条容器 = 容器.querySelector('.ryd-tooltip-bar-container');
                if (条容器) 条容器.title = 提示文本;
                return 容器;
            }

            // 首次创建：用 DOM API 逐个 createElement 构建，规避 Trusted Types
            const 新设计 = !!document.getElementById('comment-teaser');
            容器 = document.createElement('div');
            容器.className = 'ryd-tooltip ' + (新设计 ? 'ryd-tooltip-new-design' : 'ryd-tooltip-old-design');
            容器.setAttribute(比例条标记, '');
            容器.style.width = 宽度px + 'px';

            const 条容器 = document.createElement('div');
            条容器.className = 'ryd-tooltip-bar-container';
            条容器.title = 提示文本;

            const 外条 = document.createElement('div');
            外条.id = 'ryd-bar-container';
            外条.style.width = '100%';
            外条.style.height = '2px';

            const 内条 = document.createElement('div');
            内条.id = 'ryd-bar';
            内条.style.width = 点赞比.toFixed(2) + '%';
            内条.style.height = '100%';

            外条.appendChild(内条);
            条容器.appendChild(外条);
            容器.appendChild(条容器);

            const 操作栏 = 获取操作栏();
            (操作栏 || document.body).appendChild(容器);
            return 容器;
        }

        // 统一格式化比例条提示文本：
        //   只要该方数量 > 0，其百分比就至少显示 1%（向上取整，避免 0.24% 被抹成 0% 造成误导）；
        //   对应另一方则至多 99%，保证两者相加恒为 100%。
        function 格式比例提示(点赞数, 倒赞数, 点赞比, 倒赞比) {
            let 赞显示 = Math.round(点赞比);
            let 倒显示 = Math.round(倒赞比);
            // 有倒赞却不占整 1% → 拔到 1%，赞相应让出
            if (倒赞数 > 0 && 倒显示 === 0) { 倒显示 = 1; 赞显示 = 99; }
            // 有赞却不占整 1% → 拔到 1%，倒相应让出
            if (点赞数 > 0 && 赞显示 === 0) { 赞显示 = 1; 倒显示 = 99; }
            // 两边都为 0 时回退到 50/50，避免出现 0% / 0%
            if (赞显示 === 0 && 倒显示 === 0) { 赞显示 = 50; 倒显示 = 50; }
            return `${格式化数字(点赞数)} / ${格式化数字(倒赞数)}（赞 ${赞显示}% · 倒赞 ${倒显示}%）`;
        }

        // 取用于比例条的点赞数：只使用 RYD API 返回值
        function 取比例条点赞数(数据) {
            if (Number.isFinite(数据?.likes)) {
                return 数据.likes;
            }
            return 0;
        }

        function 移除倒赞比例条() {
            document.querySelectorAll('[' + 比例条标记 + ']').forEach(节点 => 节点.remove());
        }

        // 关闭功能时，清理所有已注入的痕迹
        function 清除倒赞注入() {
            倒赞当前视频ID = null;
            移除倒赞比例条();
            // 移除注入的倒赞文本，并还原按钮形态
            document.querySelectorAll('[' + 倒赞文本标记 + ']').forEach(节点 => {
                const 按钮 = 节点.closest('button') || 节点.parentElement;
                节点.remove();
                if (按钮) 还原倒赞按钮形状(按钮);
            });
            if (倒赞注入观察器) { 倒赞注入观察器.disconnect(); 倒赞注入观察器 = null; }
            if (倒赞拉取定时器) { clearTimeout(倒赞拉取定时器); 倒赞拉取定时器 = null; }
            if (倒赞注入防抖定时器) { clearTimeout(倒赞注入防抖定时器); 倒赞注入防抖定时器 = null; }
            if (倒赞重连定时器) { clearTimeout(倒赞重连定时器); 倒赞重连定时器 = null; }
            logInfo('已清除预测倒赞注入');
        }

        // 主入口：判定页面是否为视频页，决定是否拉取并注入
        async function 处理预测倒赞() {
            if (!选项.预测倒赞数据) return;
            const 视频ID = 提取视频ID();
            if (!视频ID) return; // 非视频页（首页/搜索/频道）不处理

            // Shorts 页面：操作栏结构与普通视频不同，单独走简化逻辑
            if (是否Shorts()) {
                await 处理Shorts倒赞(视频ID);
                return;
            }

            if (倒赞当前视频ID === 视频ID) {
                // 同一视频：仅当 YouTube 重渲染清空了倒赞文本时才补写，避免高频 DOM 写入
                修复倒赞文本();
                return;
            }
            倒赞当前视频ID = 视频ID;

            // 防止并发：同一视频只在拉取完成后才允许下一次
            if (倒赞拉取中ID === 视频ID) return;
            倒赞拉取中ID = 视频ID;

            const 数据 = await 拉取倒赞数据(视频ID);
            倒赞拉取中ID = null;
            if (!数据 || 数据.失败) return;

            // 等倒赞按钮容器就绪（点赞按钮用于克隆文字模板，倒赞按钮用于挂文本）
            // 这里只等「容器渲染出来」这一刻，之后改写都由周期/观察器兜底，
            // 不再把按钮引用长期缓存进闭包（避免节点被替换后引用失效）。
            const 倒赞按钮 = await 等待多选(倒赞选择器表.倒赞按钮, 4000);
            if (!倒赞按钮) { logInfo('未找到倒赞按钮，跳过注入（等待周期定时器重试）'); return; }

            注入倒赞(数据);
        }

        // 统一的「按数据把倒赞同步到前台 DOM」：每次都重新查询点赞/倒赞按钮，绝不持有旧引用。
        // 原因：YouTube 用 Polymer 重渲染时会把整个按钮节点替换掉，旧的按钮引用会变成脱离 DOM
        // 的死节点，注入到死节点上的文字/比例条页面上根本看不到——这正是「日志显示已注入、数据也有、
        // 但前台时有时无」的根因。返回 true 表示本轮实际改写了 DOM（供观察器抑制重入）。
        let 倒赞同步中 = false;
        function 同步倒赞注入(数据) {
            if (!数据 || 数据.失败) return false;

            const 点赞按钮 = 获取点赞按钮();
            const 倒赞按钮 = 获取倒赞按钮();
            if (!倒赞按钮) return false; // 按钮尚未渲染出来，等下一轮周期/防抖重试

            let 写入 = false;
            const 期望文本 = 格式化数字(数据.dislikes);

            // 1. 倒赞文字容器：没有就克隆点赞按钮的文字模板，有就校正文本
            let 文本节点 = 获取倒赞文本节点(倒赞按钮);
            if (!文本节点) {
                if (!点赞按钮) return false; // 拿不到文字模板，等下一轮
                文本节点 = 创建倒赞文本容器(点赞按钮, 倒赞按钮);
                if (文本节点) 写入 = true;
            }
            if (文本节点) {
                if (文本节点.textContent !== 期望文本 || 文本节点.hasAttribute('is-empty')) {
                    文本节点.textContent = 期望文本;
                    文本节点.removeAttribute('is-empty'); // RYD 同款：去掉空标记让文字显示
                    写入 = true;
                }
                // 形态兜底：重渲染后「图标+文字」类名会丢，文字又被藏起来，每次都补一遍
                更新倒赞按钮形状(获取原生按钮(倒赞按钮) || 倒赞按钮);
            }

            // 2. 比例条（开关控制）：已存在则刷新宽度/比例，缺失则重建
            if (选项.倒赞比例条) {
                创建比例条(取比例条点赞数(数据), 数据.dislikes);
            }
            return 写入;
        }

        // 注入倒赞文本 + 比例条（首次拉取到数据后调用）
        function 注入倒赞(数据) {
            const 写入 = 同步倒赞注入(数据);
            if (写入) {
                显示通知('已预测倒赞数据 👎', 'success', 2000);
                logOk('倒赞已注入:', 格式化数字(数据.dislikes));
            } else {
                logInfo('倒赞注入本轮跳过：按钮未就绪或已是正确状态');
            }
            // 绑定持久化观察器，YouTube 重渲染后由它 + 周期定时器负责补写
            绑定倒赞注入观察器();
        }

        // 同视频情况下：把缓存里的倒赞重新同步到前台（按钮被重渲染清空时补回）
        function 修复倒赞文本() {
            const 视频ID = 倒赞当前视频ID;
            if (!视频ID) return;
            const 缓存 = 倒赞缓存.get(视频ID);
            if (!缓存 || 缓存.失败) return;
            同步倒赞注入(缓存);
            绑定倒赞注入观察器(); // 幂等：观察目标没变就直接 return，变了才重新挂到新节点
        }

        // 持久化观察器：挂在「操作栏按钮容器」这个相对稳定的祖先上。
        // 策略：注入完成后断开观察器 → 延迟重连，避免自身 DOM 修改触发立即重入。
        let 倒赞注入防抖定时器 = null;
        let 倒赞重连定时器 = null;
        function 绑定倒赞注入观察器() {
            const 观察目标 = 获取操作栏()
                || document.querySelector('ytd-menu-renderer.ytd-watch-metadata');
            if (!观察目标) return;

            if (倒赞注入观察器 && 倒赞注入观察器.观察目标 === 观察目标) return;

            if (倒赞注入观察器) 倒赞注入观察器.disconnect();
            const 观察器 = new MutationObserver(() => {
                if (倒赞同步中) return;
                clearTimeout(倒赞注入防抖定时器);
                倒赞注入防抖定时器 = setTimeout(() => {
                    const 视频ID = 倒赞当前视频ID;
                    if (!视频ID) return;
                    const 缓存 = 倒赞缓存.get(视频ID);
                    if (!缓存 || 缓存.失败) return;
                    // 注入前先断开观察器，防止自身写入触发回环
                    if (倒赞注入观察器) 倒赞注入观察器.disconnect();
                    倒赞同步中 = true;
                    try { 同步倒赞注入(缓存); } finally { 倒赞同步中 = false; }
                    // 延迟重连观察器
                    clearTimeout(倒赞重连定时器);
                    倒赞重连定时器 = setTimeout(() => {
                        if (观察目标.isConnected) {
                            观察器.观察目标 = 观察目标;
                            观察器.observe(观察目标, { childList: true, subtree: true });
                        }
                    }, 300);
                }, 50);
            });
            观察器.观察目标 = 观察目标;
            观察器.observe(观察目标, { childList: true, subtree: true, characterData: true });
            倒赞注入观察器 = 观察器;
        }

        // Shorts 页面：右侧只有一组图标按钮，没有可克隆的文字容器。
        // 在倒赞按钮下挂一个文字节点显示倒赞数。
        async function 处理Shorts倒赞(视频ID) {
            if (倒赞拉取中ID === 视频ID) return;
            倒赞拉取中ID = 视频ID;
            const 数据 = await 拉取倒赞数据(视频ID);
            倒赞拉取中ID = null;
            if (!数据 || 数据.失败) return;

            const 倒赞按钮 = await 等待多选(倒赞选择器表.倒赞按钮, 4000);
            if (!倒赞按钮) return;

            // 在按钮容器下挂一个文字节点显示倒赞数
            let 文本 = 倒赞按钮.querySelector('.shorts-dislike-count');
            if (!文本) {
                文本 = document.createElement('div');
                文本.className = 'shorts-dislike-count';
                文本.style.cssText = 'text-align:center;font-size:12px;color:var(--yt-spec-text-secondary,#aaa);margin-top:-6px;line-height:1.5;';
                倒赞按钮.appendChild(文本);
            }
            文本.textContent = 格式化数字(数据.dislikes);
            logOk('Shorts 倒赞已注入:', 格式化数字(数据.dislikes));
        }

        // SPA 切换视频时重置倒赞状态
        function 倒赞导航重置() {
            倒赞当前视频ID = null;
            倒赞拉取中ID = null;
            if (倒赞注入观察器) { 倒赞注入观察器.disconnect(); 倒赞注入观察器 = null; }
            // 延后处理，给 YouTube 一点时间渲染新页面的按钮
            if (选项.预测倒赞数据) {
                clearTimeout(倒赞拉取定时器);
                倒赞拉取定时器 = setTimeout(处理预测倒赞, 600);
            }
        }

        // ===== 绕过年龄限制 =====
        // 同一视频只跳一次：跳转本身会触发重新加载，若无条件反复跳就会变成刷新死循环，播放反而彻底坏掉。
        const 已跳转视频ID集 = new Set();

        function 绕过年龄限制() {
            if (!选项.年龄限制绕过) return;
            const 年龄关键词 = /年龄|年龄限制|年龄验证|age\s*restriction|age-?restricted|confirm\s*your\s*age|verify\s*your\s*age|must be \d+|18\+|未满\s*18|成年/i;
            const 年龄弹窗 = Array.from(document.querySelectorAll('ytd-enforcement-message-view-model')).find(弹窗 => {
                const 文本 = (弹窗.innerText || '').replace(/\s+/g, ' ').trim();
                const 是年龄提示 = 年龄关键词.test(文本);
                const 是广告拦截提示 = /adblock|allow\s*ads|blocker|ads\s*violate|使用广告拦截器|广告拦截器|允许展示 YouTube 广告|试用 YouTube Premium|将无法播放视频|报告问题/i.test(文本);
                return 是年龄提示 && !是广告拦截提示;
            });

            // 只有「本轮真的检测并移除了年龄弹窗」才允许走 nocookie 兜底跳转。
            // 否则任何 readyState 异常的视频都可能被我们无故跳走——旧版那个
            // `ytd-player .ytd-watch-flexy[ad-blocked]` 选择器根本匹配不到东西，
            // 逻辑等价于「只要视频卡住就跳转」，是播放异常的隐患来源。
            let 本轮已移除 = false;
            if (年龄弹窗) {
                年龄弹窗.remove();
                记录拦截('年龄限制绕过');
                显示通知('已绕过年龄限制', 'success');
                本轮已移除 = true;
            }
            if (!本轮已移除) return;

            // 若移除弹窗后视频仍被卡住（readyState 0 且暂停），才降级到无 Cookie 嵌入页播放
            const 视频 = document.querySelector('video');
            if (!视频 || !视频.paused || 视频.readyState !== 0) return;

            const 视频ID = new URLSearchParams(window.location.search).get('v');
            if (!视频ID) return;
            if (已跳转视频ID集.has(视频ID)) return; // 这个视频已经跳过一次，绝不再跳（防刷新循环）
            已跳转视频ID集.add(视频ID);

            logOk('年龄限制兜底：跳转到 youtube-nocookie 嵌入页播放', 视频ID);
            window.location.href = `https://www.youtube-nocookie.com/embed/${视频ID}?autoplay=1`;
        }

        // ===== 隐藏页面级广告位（不碰播放器内部容器） =====
        // 反检测原则：#player-ads、.ytp-ad-overlay-container、.ytp-ad-image-overlay、.ytp-featured-product
        // 这些「播放器内部」的广告容器一个都不能动——YouTube 会注入它们并用 getComputedStyle /
        // getBoundingClientRect 校验是否真实渲染，元素消失即判定为广告被拦截，随即弹窗阻断播放。
        //
        // 0.8.6 起信息流/侧栏广告全部改由 CSS 隐藏（见 应用增强样式），这里只留两类「必须动 DOM」的事：
        //   ① CSS 没能隐藏掉、仍然占着版面的容器（正常情况下这是空转）
        //   ② engagement 面板里确含广告的那一个面板（评论区面板绝不动）
        // 0.9.0 起连这两类也改成**隐藏而非移除**：元素是否仍挂在文档里（isConnected / parentNode）
        // 是站方最容易做的存在性校验，删节点等于自曝；而 display:none 对外观的效果完全一样。
        // 计数规则：同一节点只用 WeakSet 计一次、每轮上报封顶 50，避免「隐藏→重建→再隐藏」把计数刷爆。
        const 已计数广告节点 = new WeakSet();

        // 统一的「藏掉一个节点」入口：只改样式，绝不 remove()
        function 隐藏节点(节点) {
            if (!节点 || !节点.style) return false;
            try {
                节点.style.setProperty('display', 'none', 'important');
                return true;
            } catch (e) {
                return false;
            }
        }

        function 清理页面广告() {
            if (!选项.广告过滤) return;
            let 本轮计数 = 0;

            const 页面广告选择器 = [
                'ytd-ad-slot-renderer',
                'ytd-in-feed-ad-layout-renderer',
                'ytd-promoted-sparkles-web-renderer',
                'ytd-promoted-video-renderer',
                'ytd-display-ad-renderer',
                'ytd-search-pyv-renderer',
                '#masthead-ad',
                'ytd-merch-shelf-renderer',
                '.yt-mealbar-promo-renderer'
            ];

            页面广告选择器.forEach(选择器 => {
                document.querySelectorAll(选择器).forEach(元素 => {
                    // 反检测红线：播放器内部容器一律不碰（ytd-ad-slot-renderer 也会出现在 #player-ads 里）
                    if (元素.closest && 元素.closest('#player-ads')) return;
                    if (已计数广告节点.has(元素)) return; // 同一节点只处理/计数一次
                    // 已被 CSS 隐藏（display:none → 尺寸归零）就什么都不做：
                    // 这一步让常规情况下的「清理」退化成空转，彻底断掉隐/建的渲染循环。
                    if (元素.offsetWidth === 0 && 元素.offsetHeight === 0) return;
                    已计数广告节点.add(元素);
                    隐藏节点(元素);
                    本轮计数++;
                });
            });

            // 单独处理 engagement 面板：评论区一律保留，其余仅当确含广告/赞助内容才隐藏。
            document.querySelectorAll('ytd-engagement-panel-section-list-renderer').forEach(面板 => {
                if (面板.closest('#player-ads')) return; // 播放器下属面板同样不碰
                if (已计数广告节点.has(面板)) return; // 同一面板只计一次
                // ① 目标 ID 命中评论区 → 保留（Shorts 与普通视频的评论都依赖它）
                const 目标ID = 面板.getAttribute('target-id') || '';
                if (目标ID.includes('comment')) return;
                // ② 面板里已渲染出评论组件 → 同样保留，防止评论区加载完成后再被误处理
                if (面板.querySelector(
                    'ytd-comments, ytd-comments-header-renderer, ' +
                    'ytd-comment-thread-renderer, ytd-comment-renderer, ' +
                    'ytd-shorts-comment-thread-renderer'
                )) return;
                // ③ 其余面板：只有内含广告 / 赞助推广标记时才隐藏
                const 含广告 = 面板.querySelector(
                    'ytd-ads-engagement-panel-content-renderer, ytd-ad-slot-renderer, ' +
                    'ytd-compact-promoted-video-renderer, ytd-promoted-sparkles-web-renderer'
                ) || /赞助|sponsored/i.test(面板.textContent || '');
                if (含广告) {
                    已计数广告节点.add(面板);
                    隐藏节点(面板);
                    本轮计数++;
                }
            });

            if (本轮计数 <= 0) return;
            // 单轮封顶 50：正常一页页面级广告位是「几十个」量级，超过就说明 YouTube 在反复重建，
            // 此时按 50 计并留一条日志，既不让面板数字失真，也保留「确实发生异常重建」的线索。
            const 上报数量 = Math.min(本轮计数, 50);
            if (本轮计数 > 50) {
                logWarn('单轮页面广告隐藏命中 ' + 本轮计数 + ' 个，按 50 封顶计数（疑似页面反复重建）');
            }
            记录拦截('广告过滤', 上报数量);
            显示通知(`已隐藏 ${上报数量} 个页面广告位`, 'ad-blocked');
        }

        // ===== 「广告拦截器违反 YouTube 服务条款」这张墙的处理 =====
        // 需要这一层的场景：本会话/本账号此前已经被判过（服务端标记通常要过一段时间才过期），
        // 于是页面一加载就把墙下发下来。此时网络层已经拦不到它（墙可能来自首屏 HTML 或缓存响应），
        // 只能就地处理：
        //   ① 隐藏而不移除 —— 移除会触发 Polymer 重建，而且「节点消失」本身又是一条拦截器证据；
        //   ② 摘掉 player-unavailable 并放开播放器尺寸 —— 否则墙看不见了，画面还是黑的；
        //   ③ 调 playVideo() 复位播放器 —— 这是播放器 API，不产生 isTrusted=false 的 DOM 事件；
        //   ④ 仍然拉不动流 → 交给「可播性自愈」重拉（见下）。
        // 文案收紧为「只认广告拦截类」：年龄、版权、地区限制、Premium 推广一律不碰——那些不是我们造成的，
        // 替用户「解锁」它们只会把问题搅浑。
        // 0.11.2：文案表扩容——YouTube 会 A/B 试点新的墙文案，旧表追不上就出现
        // 「墙节点在、文案不认」的缺口（下方 处理违规弹窗 已有结构级兜底，这里只做第一道粗筛）。
        // 新增收敛在「广告拦截语义」内：ad ?block 覆盖 adblock/ad blocker；
        // 违反…条款/terms 覆盖服务条款类；interruptions/中断问题 与「有中断问题?」提示同源。
        // 年龄、版权、地区、Premium 推广仍然一律不碰——那些不是我们造成的。
        const 违规弹窗文案 = /广告拦截|ad ?block|adblock|允许.{0,12}广告|违反.{0,16}(服务条款|条款|terms)|interruptions|中断问题/i;
        let 违规弹窗处理次数 = 0;
        let 违规弹窗上次时间 = 0;
        let 已解锁墙节点 = null; // 已经解封过的那一个墙节点：同一堵墙只计数/提示一次

        // 解除播放器封禁：把 Polymer 打上的封锁属性摘掉，并给 CSS 一个「允许放开」的开关。
        // data-ns-unblocked 只在确认存在广告拦截墙时才打，这样真·不可播放的视频不会被误放开。
        function 解除播放器封禁() {
            try { document.documentElement.setAttribute('data-ns-unblocked', '1'); } catch (e) { }
            try {
                const 观看区 = document.querySelector('ytd-watch-flexy');
                if (观看区 && 观看区.hasAttribute('player-unavailable')) {
                    观看区.removeAttribute('player-unavailable');
                }
            } catch (e) { }
            try {
                const 播放器容器 = document.querySelector('#player-container');
                if (播放器容器 && 播放器容器.hasAttribute('hidden')) 播放器容器.removeAttribute('hidden');
            } catch (e) { }
            const 播放器 = document.querySelector('#movie_player');
            if (播放器 && typeof 播放器.playVideo === 'function') {
                // 0.10.9 关键修正：媒体还没挂上时调 playVideo()，会把播放器推进到
                // 「playing 但 0:00、画面全黑」那一态（用户截图里的第二态），而且它无从回退。
                // 所以先确认媒体真的挂上了再播；没挂上就只做预载——cue 不自动播放，
                // 不触发 autoplay 拦截，也不会改变播放器的 playing 状态。
                if (媒体已就绪(取视频元素())) {
                    try { 播放器.playVideo(); } catch (e) { }
                } else {
                    const 视频ID = 取视频ID(播放器);
                    const 现在锁 = Date.now();
                    // 救援状态机已经在爬阶梯时不再插一脚：两边同时 cue/load 只会互相打断
                    if (视频ID && 救援阶段 === 0 && 可取重拉锁(现在锁)) {
                        重拉锁时间 = 现在锁;
                        logInfo('播放器还没有媒体，改用预载（cueVideoById）代替 playVideo');
                        调播放器加载(播放器, 'cue', 视频ID, 取播放位置(播放器, 取视频元素()));
                    }
                }
            }
        }

        function 撤销解封标记() {
            try {
                if (document.documentElement.hasAttribute('data-ns-unblocked')) {
                    document.documentElement.removeAttribute('data-ns-unblocked');
                }
            } catch (e) { }
        }

        function 处理违规弹窗() {
            if (!选项.违规弹窗处理) return;
            const 现在 = Date.now();
            if (现在 - 违规弹窗上次时间 < 800) return; // 去抖：巡检 500ms 一轮，无条件跑会白烧 CPU

            try {
                const 墙体 = document.querySelector('ytd-enforcement-message-view-model');
                if (!墙体) { 撤销解封标记(); return; }

                const 文本 = (墙体.innerText || 墙体.textContent || '').replace(/\s+/g, ' ').trim();
                // 0.11.2：文案不匹配不再直接放弃。
                // 为什么改：这个组件（ytd-enforcement-message-view-model）在 YouTube 页面结构里
                // 只用于「广告拦截违规」这一种墙，而墙文案正则永远追不上 YouTube 的 A/B 新文案。
                // 旧逻辑一旦文案不匹配就 return：墙被上方 CSS 无条件 display:none 藏着、
                // ytd-watch-flexy 的 player-unavailable 也没人解除——结果就是「墙看不见了、
                // 画面还是黑的」整行宽沉默纯黑，正是本 Bug 的主形态之一。
                // 现在把「节点存在」本身作为结构级证据兜底：
                //   · 文案命中 → 按墙处理（计数 + 提示，路径同旧版）；
                //   · 文案未命中，但播放器正处于 ERROR 态、或墙内文字为空（纯图标/骨架墙）→
                //     同样按墙解封布局，只是走同一条计数提示路径，日志里保留原文以便排查。
                let 是墙 = 违规弹窗文案.test(文本);
                if (!是墙) {
                    let 播放器在错误态 = false;
                    try {
                        const 巡检播放器 = document.querySelector('#movie_player');
                        const 巡检响应 = (巡检播放器 && typeof 巡检播放器.getPlayerResponse === 'function')
                            ? 巡检播放器.getPlayerResponse() : null;
                        播放器在错误态 = !!(巡检响应 && 巡检响应.playabilityStatus &&
                            巡检响应.playabilityStatus.status === 'ERROR');
                    } catch (e) { }
                    if (播放器在错误态 || 文本 === '') 是墙 = true;
                }
                if (!是墙) return; // 既无文案证据、播放器也不是 ERROR：交回给 YouTube 自己处理

                违规弹窗上次时间 = 现在;
                if (已解锁墙节点 !== 墙体) {
                    已解锁墙节点 = 墙体;
                    违规弹窗处理次数++;
                    记录拦截('违规弹窗处理');
                    // 这条日志是「到底有没有被检测到」的唯一可信线索：计数只说明我们处理过一堵墙
                    logInfo('已定位广告拦截墙，文案前 80 字：', 文本.slice(0, 80));
                    logOk('广告拦截墙已隐藏并释放播放器（本页第 ' + 违规弹窗处理次数 + ' 次）');
                    显示通知('已自动跳过广告拦截提示 🛡️', 'success');
                }
                解除播放器封禁();
            } catch (e) {
                logWarn('处理违规弹窗失败:', e && e.message);
            }
        }

        // ===== 可播性节流自愈（playability throttling）=====
        // YouTube 对被判定「在用拦截器」的会话还有一手更阴的处置：不禁播，只把媒体流掐住——
        // 播放器一直转圈、统计信息里 buffer_health 恒为 "0.00 s"、resolution 恒为 "0x0"，
        // 看上去像网络卡了。uBlock Origin 的对策很直接：认出这个特征就 loadVideoById 重拉一次。
        // 这里照做，并加次数上限 + 退避，避免把「真的网络差」变成无限重拉。
        //
        // 0.11.2（现场取证后扩展）：实测黑屏的主形态其实是「起播即被掐」——playabilityStatus=OK、
        // streamingData 完整（formats 1 + adaptiveFormats 32）、video.currentSrc 已挂 blob: 源，
        // 但 video.readyState=0 / networkState=2 / 0x0 画面 / currentTime 恒 0:00，持续 45 秒+冻结，
        // 且节流是**时间窗冷却型**：手动 F5 也要等冷却过期，SPA 同会话稍早同视频却能正常转起。
        // 旧版认不出这个形态的三个实锤：① resolution 用 !== '0x0' 严格全等，实测值
        // "0x0@60 / 1920x1080@60" 永不命中（本函数在此形态下是死代码）；② 位置>=3 门槛把
        // 「起播即被掐」（位置恒 0）整体排除；③ 就算救援放弃，此形态 playabilityStatus=OK、
        // 页面没有错误屏元素，「放出真实错误」无处安放 → 沉默黑屏。
        // 对策：检测改造 + 重拉升级（先 pause 再 load 强制重建媒体管线）+ 配额提到 8 次
        // （间隔 12s±jitter ≈ 覆盖 96-120s 的典型冷却窗口）+ 配额用尽后诚实提示并自动刷新一次。
        const 最大重拉次数 = 8;      // 0.11.2：3 → 8，覆盖时间窗冷却窗口（详见上方说明）
        const 重拉间隔基准 = 12000;  // 0.11.2：3s → 12s±jitter，节流是冷却型，密集重拉毫无意义
        const 管线空载阈值 = 12000;  // 0.11.3：管线空载连续 12 秒才动手（QA 建议 10-15s，避开 SPA 初始化竞态）
        let 重拉次数 = 0;
        let 重拉成功次数 = 0;        // 0.11.2：重拉后回读 readyState>=2 的成功次数（诊断 + 提示「已恢复」用）
        let 重拉验证中 = false;      // 0.11.2：刚发起过重拉、等下一轮采样回读 readyState 验证结果
        let 重拉用尽已提示 = false;  // 0.11.2：配额用尽的诚实提示只弹一次（换视频后重置）
        let 重拉上次时间 = 0;
        let 卡死起始时间 = 0;
        let 管线空载起始时间 = 0;    // 0.11.3：「管线空载」形态的独立计时（与形态 A/B 的 6 秒窗互不干扰）
        let 上次采样时间 = 0;
        // 0.11.4：巡检心跳与执行计数（QA Round 2 要求的「分离检测/动作」诊断位）。
        // QA 实测：受控/后台标签页里 nsdiag 检测字段实时更新（诊断 interval 存活），但
        // 救援/重拉动作 0 执行——主巡检的 500ms 链式 setTimeout 被 Chrome intensive
        // throttling 压到极慢甚至断链，动作层与检测层由不同定时器驱动是致命割裂。
        // 这组变量让 nsdiag 直接回答「主巡检还活着吗、动作层跑没跑」：
        //   巡检心跳 = 距上次主巡检的毫秒数（-1 = 从未跑过）；主巡检次数 / 自愈巡检次数 = 累计执行数。
        // 放在节流变量区声明（而非 初始化 旁）：顶层 catch 兜底路径会在声明行执行前调 初始化()，
        // 声明越靠前，TDZ 死区窗口越小。
        let 巡检心跳Worker = null;
        let 上次巡检时刻 = 0;
        let 主巡检次数 = 0;
        let 自愈巡检次数 = 0;

        // 0.11.2：重拉前提——服务端这次给的响应必须「可播」（非 ERROR 且有流）。
        // ERROR 无流属于硬不可播通路管的事（真实错误展示），重拉一万次也不会有流，
        // 绝不能在这里把「真不可播」变成无限重拉。
        function 节流重拉前提成立(播放器) {
            try {
                const 响应 = (typeof 播放器.getPlayerResponse === 'function') ? 播放器.getPlayerResponse() : null;
                const 状态 = 响应 && 响应.playabilityStatus;
                if (!状态 || 状态.status === 'ERROR') return false;
                const 流 = 响应.streamingData;
                return !!(流 && ((流.adaptiveFormats && 流.adaptiveFormats.length) || (流.formats && 流.formats.length)));
            } catch (e) {
                return false;
            }
        }

        // 0.11.3：「管线空载」判据——媒体管线根本没挂上源。
        // networkState=0（NETWORK_EMPTY：连 src 都没有）+ readyState=0（一帧没到）+ currentSrc 为空。
        // 与形态 B 的区别：B 是「src 已挂（blob:）、管线在加载但服务端不给数据」（networkState=2），
        // C 是「src 压根没 attach」。QA 实测指纹：SPA 导航后 state∈{5,3} + readyState=0 +
        // networkState=0 + currentSrc=null + resolution 0x0 + duration=null，持续 40-90+ 秒。
        // 健康的 cued 态（正常预载完成）readyState>=1（元数据已到），不会命中本判据——
        // 所以它可以安全地把「假 cued」（cue 了但管线空）与健康等待区分开。
        function 管线空载(视频) {
            if (!视频) return false;
            try {
                if (视频.readyState !== 0 || 视频.networkState !== 0) return false;
                if (视频.currentSrc) return false;
                let 当前位置 = -1;
                try { 当前位置 = Number.isFinite(视频.currentTime) ? 视频.currentTime : -1; } catch (e) { }
                if (当前位置 > 0) return false; // 走过画面就不是空载（防直播/循环流误判）
                return true;
            } catch (e) {
                return false;
            }
        }

        function 可播性自愈() {
            自愈巡检次数++; // 0.11.4：进入计数——nsdiag 里「检测字段=1 但此数不动」即可断定动作层没跑
            if (!选项.违规弹窗处理) return; // 与墙的处理共用一个开关：都属于「反检测兜底」

            // 巡检是 500ms 一轮，但 getStatsForNerds() 要现算一坨统计对象，1s 采样一次足够
            const 采样时刻 = Date.now();
            if (采样时刻 - 上次采样时间 < 1000) return;
            上次采样时间 = 采样时刻;

            const 播放器 = document.querySelector('#movie_player');
            if (!播放器 || typeof 播放器.getStatsForNerds !== 'function') return;
            const 视频 = 取视频元素();

            // 0.11.2：上一轮重拉后的回读验证——readyState>=2（HAVE_CURRENT_DATA，真出了画面）
            // 才算这次重拉成功；成功即清零节流计时。旧版调完就当「已尽力」，从不回读，
            // 分不清「没重载」和「重载了但冷却窗还没过」。
            if (重拉验证中 && 视频 && 视频.readyState >= 2) {
                重拉验证中 = false;
                重拉成功次数++;
                卡死起始时间 = 0;
                管线空载起始时间 = 0;
                logOk('节流重拉已生效（readyState=' + 视频.readyState + '，第 ' + 重拉成功次数 + ' 次成功）');
            }

            const 状态 = (typeof 播放器.getPlayerState === 'function') ? 播放器.getPlayerState() : -1;

            // 服务端没给可播的流（ERROR / 无流 / 拿不到响应）→ 不是节流，撤计时交给别的通路
            if (!节流重拉前提成立(播放器)) { 卡死起始时间 = 0; 管线空载起始时间 = 0; return; }

            // ---- 形态 A（旧行为保留）：看着看着被掐断 ----
            // state=3(buffering) + buffer_health 0.00s + resolution 归零 + 已播过 3 秒以上。
            // 0.11.2：resolution 改前缀匹配 /^0x0/——实测字符串是 "0x0@60 / 1920x1080@60"，
            // 旧版 !== '0x0' 严格全等永远不命中，这一整条检测在此形态下是死代码。
            let 形态A命中 = false;
            let 节流原文 = '';
            let 形态A位置 = 0;
            try {
                const 统计 = 播放器.getStatsForNerds();
                if (统计) {
                    节流原文 = String(统计.resolution || '');
                    const 缓冲归零 = String(统计.buffer_health_seconds || '') === '0.00 s';
                    if (状态 === 3 && /^0x0/.test(节流原文) && 缓冲归零) {
                        let 进度 = null;
                        try { 进度 = 播放器.getProgressState && 播放器.getProgressState(); } catch (e) { }
                        if (进度 && Number.isFinite(进度.current) && 进度.current > 3) {
                            形态A命中 = true;
                            形态A位置 = Math.floor(进度.current);
                        }
                    }
                }
            } catch (e) { }

            // ---- 形态 B（0.11.2 新增）：起播即被掐 ----
            // 判据：state ∈ {1,3}（1/3 只能由播放请求产生，autoplay 拦截时是 -1/5——所以这本身就是
            // 「用户要播放」的证据，重拉无需再等交互）+ video.readyState===0（HAVE_NOTHING，一帧
            // 没到）+ networkState===2（NETWORK_LOADING：管线在加载但服务端不给数据）+ currentTime 恒 0。
            // 与正常慢网起播在单帧上无法区分，靠「连续 6 秒 + 配额 + 12s 间隔」三道闸兜住误伤：
            // 正常起播 4-5 秒内 readyState 必然爬升，爬升即撤计时，不会触发重拉。
            let 形态B命中 = false;
            if ((状态 === 1 || 状态 === 3) && 视频 &&
                视频.readyState === 0 && 视频.networkState === 2) {
                let 当前位置 = -1;
                try { 当前位置 = Number.isFinite(视频.currentTime) ? 视频.currentTime : -1; } catch (e) { }
                if (当前位置 === 0) 形态B命中 = true;
            }

            // ---- 形态 C（0.11.3 新增，QA 回归实测发现）：管线空载 ----
            // 判据：state ∈ {1,3} + 管线空载()（readyState=0 + networkState=0 + 无 currentSrc）。
            // 为什么单独一档：形态 B 的 networkState===2 只覆盖「src 已挂、加载被掐」，而 QA 实测的
            // SPA 导航后形态 src 压根没 attach（networkState=0），B 永远不命中 → 无任何自愈。
            // ⚠ 刻意不含 state=5（主理人规格·陷阱一）：cued 是「用户还没点播放」的等待态，
            // 0.11.0 专门修过「SPA 加载后被误 cue」的回归，纳入自愈会放大指纹、打断正常预载。
            // pre-click 的「假 cued」交给救援状态机管（0.11.3 的假 cued 修正把它纳入空载计时），
            // 用户点播放后 state 自然离开 5 进入 1/3，本形态届时接管。
            // 阈值放宽到 12 秒（QA 建议 10-15s）：SPA 导航后播放器初始化/重建 <video> 有竞态，
            // 且 dQw4w9WgXcQ 实测 1-3 分钟会自然恢复——不抢跑，但也不能放任 90 秒黑屏。
            let 形态C命中 = false;
            if ((状态 === 1 || 状态 === 3) && 管线空载(视频)) {
                形态C命中 = true;
            }

            if (!形态A命中 && !形态B命中 && !形态C命中) {
                卡死起始时间 = 0;
                管线空载起始时间 = 0;
                return;
            }

            const 现在 = Date.now();
            // 两档独立计时：形态 A/B 用 6 秒窗（正常起播 4-5 秒内 readyState 必然爬升），
            // 形态 C 用 12 秒窗（SPA 初始化竞态更宽）。任一成熟即进入配额/重拉流程。
            if (形态A命中 || 形态B命中) {
                if (!卡死起始时间) 卡死起始时间 = 现在;
            } else {
                卡死起始时间 = 0;
            }
            if (形态C命中) {
                if (!管线空载起始时间) 管线空载起始时间 = 现在;
            } else {
                管线空载起始时间 = 0;
            }
            const 节流已成熟 = 卡死起始时间 && (现在 - 卡死起始时间 >= 6000);
            const 空载已成熟 = 管线空载起始时间 && (现在 - 管线空载起始时间 >= 管线空载阈值);
            if (!节流已成熟 && !空载已成熟) return; // 连续窗口未满：正常起播/缓冲/SPA 初始化已在上一步撤计时

            // ---- 配额用尽：诚实化 ----
            // 此形态 playabilityStatus=OK、页面根本没有错误屏元素，「放出真实错误」无处安放；
            // 沉默黑屏是不可接受的，所以明确告诉用户「服务端暂时扣流，请手动刷新」，
            // 并在 120s 记账允许时替用户刷新一次（刷新后状态机自然重置，冷却若已过即恢复）。
            if (重拉次数 >= 最大重拉次数) {
                if (!重拉用尽已提示) {
                    重拉用尽已提示 = true;
                    logWarn('可播性节流重拉配额（' + 最大重拉次数 + ' 次，成功 ' + 重拉成功次数 +
                        ' 次）已用尽仍无画面（resolution=' + (节流原文 || '未知') + '）——服务端疑似持续扣流');
                    显示通知('播放器多次重拉失败，请手动刷新页面（服务端暂时扣流）', 'warning', 8000);
                    try { 更新信标('⚠ 服务端扣流：多次重拉失败，请手动刷新页面', true); } catch (e) { }
                }
                if (!自动刷新已用) {
                    const 视频ID = 取视频ID(播放器);
                    if (视频ID) 触发自动刷新(视频ID); // 内部自带 120s sessionStorage 记账防循环
                }
                return;
            }

            // 0.11.2：重拉间隔 12s±2s jitter（节流是时间窗冷却型，密集重拉既无意义又放大指纹）
            const 本轮间隔 = 重拉间隔基准 + Math.floor(Math.random() * 4001) - 2000;
            if (重拉上次时间 && 现在 - 重拉上次时间 < 本轮间隔) return;
            // 与「播放器救援」共用重拉锁：同一个 500ms 巡检里只允许发生一次 loadVideoById 类动作。
            // 旧版三个自愈函数各调一次，把播放器反复重置，反而更难挂上媒体。
            if (!可取重拉锁(现在)) return;

            const 视频ID = 取视频ID(播放器);
            if (!视频ID) return;

            // 位置：形态 A 用已验证的进度（>3 秒），形态 B/C 起播被掐/管线空载恒为 0
            const 位置 = 形态A命中 ? 形态A位置 : 0;

            重拉次数++;
            重拉上次时间 = 现在;
            卡死起始时间 = 0;
            管线空载起始时间 = 0;
            重拉锁时间 = 现在; // 上锁：本巡检周期内别的自愈函数不再重拉
            重拉验证中 = true; // 下一轮采样回读 readyState 验证结果
            logWarn('检测到可播性节流（' + (形态A命中 ? '播放中掐断' : (形态B命中 ? '起播即掐' : '管线空载')) +
                ' / buffer 0.00s / resolution ' + (节流原文 || 'n/a') + ' / readyState=' +
                (视频 ? 视频.readyState : '?') + '/networkState=' + (视频 ? 视频.networkState : '?') +
                '），第 ' + 重拉次数 + '/' + 最大重拉次数 + ' 次重拉流');
            try {
                // 0.11.2/0.11.3：先 pauseVideo 再 loadVideoById 强制重建媒体管线——单纯 load 同一 ID
                // 可能只走「已加载同视频 → 仅 seek」分支（等于没做事），实测对扣流/空载形态无效。
                // pause 先把播放器拉出当前态，load 才会真正重新拉流。形态 B/C 的 state 1/3 本身就是
                // 播放请求产生的（等价手势证据），load 的自动播放不会被 autoplay 策略误拦。
                try {
                    if (typeof 播放器.pauseVideo === 'function') 播放器.pauseVideo();
                } catch (e2) { }
                // 对象参数形式：数组形式在站点播放器上会丢掉位置，等于把用户已经看过的进度重置到 0
                播放器.loadVideoById({ videoId: 视频ID, startSeconds: 位置 });
            } catch (e) {
                重拉验证中 = false;
                logWarn('重拉流失败:', e && e.message);
            }
        }

        // ===== 错误态清理（解封之后的收尾）=====
        // 播放器进入错误态时会给自己挂 .ytp-error，并用内联/样式表把 video 的 visibility 设成 hidden。
        // 我们把 errorScreen 摘掉、状态复位之后，这些痕迹不会自动撤销——表现就是有声无画。
        // 这里只在「确实解封过」（data-ns-recovered）时清理，避免干扰真正的错误提示。
        let 已修过布局 = false;

        function 清理错误态() {
            try {
                if (!document.documentElement.hasAttribute('data-ns-recovered')) return;
                const 播放器 = document.querySelector('#movie_player');
                if (!播放器 || !播放器.classList) return;

                // ① 摘掉错误态类
                if (播放器.classList.contains('ytp-error')) 播放器.classList.remove('ytp-error');

                // ①-b 解除 ytd-watch-flexy 的错误布局。
                // 这一条之前只在「页面上真的出现墙节点」时才做（处理违规弹窗 → 解除播放器封禁），
                // 而「status=ERROR」这种封法根本不会渲染墙节点，于是 player-unavailable 一直留着：
                // 播放器被铺成整行宽（1897），真正的 16:9 画面缩在中间（1301），
                // 控件条按整行宽定位，看起来就像「播放器没了、控件也没了」。这里补上。
                const 观看区 = document.querySelector('ytd-watch-flexy');
                if (观看区 && 观看区.hasAttribute('player-unavailable')) {
                    观看区.removeAttribute('player-unavailable');
                    已修过布局 = false; // 布局变了，允许再重算一次
                }
                try { document.documentElement.setAttribute('data-ns-unblocked', '1'); } catch (e) { }

                // ② ytp-transparent 是「无边框/无控件」态：进了错误态之后 YouTube 会给播放器挂上它，
                //    我们解封后它不会自己掉——表现就是画面有了、但底部控制条（播放/音量/画质）整条消失。
                //    实测 chrome 的 display 是 block、尺寸也正常，只有 visibility 被这条类压成 hidden。
                let 摘过透明 = false;
                if (播放器.classList.contains('ytp-transparent')) {
                    播放器.classList.remove('ytp-transparent');
                    摘过透明 = true;
                }
                播放器.classList.remove('ytp-hide-controls');

                // ③ 视频元素被错误态设成 visibility:hidden（有声音没画面的元凶）
                const 视频 = document.querySelector('video');
                if (视频 && 视频.style && 视频.style.visibility === 'hidden') 视频.style.visibility = 'visible';

                // ④ 布局重算：错误态下 ytd-watch-flexy 的尺寸是「整行铺满」的错布局
                //    （播放器 1897 宽、真正画面只有 1301 宽），控件条按错的宽度定位，
                //    结果就是控件跑到画面外。iron-resize 是 Polymer 的官方重算入口。
                if (!已修过布局) {
                    已修过布局 = true;
                    const 观看区 = document.querySelector('ytd-watch-flexy');
                    try {
                        if (观看区 && typeof 观看区.updateLayout === 'function') 观看区.updateLayout();
                        if (观看区 && typeof 观看区.notifyResize === 'function') 观看区.notifyResize();
                    } catch (e) { }
                    try { window.dispatchEvent(new Event('resize')); } catch (e) { }
                }

                // ⑤ 兜底：确实摘过透明类、控件条却还是 hidden → 直接钉成 visible
                if (摘过透明) {
                    const 控件条 = 播放器.querySelector('.ytp-chrome-bottom');
                    if (控件条) {
                        const 样式 = getComputedStyle(控件条);
                        if (样式.visibility === 'hidden') 控件条.style.setProperty('visibility', 'visible', 'important');
                        if (样式.opacity === '0') 控件条.style.setProperty('opacity', '1', 'important');
                    }
                }
            } catch (e) { }
        }

        // ===== 「有中断问题?」提示的精确隐藏 =====
        // YouTube 会对疑似广告拦截的会话弹一条 snackbar（文案「有中断问题?」，点进去是帮助页）。
        // 它和普通「已添加到稍后观看」这类带操作的提示共用一套 renderer，所以不做结构性一刀切，
        // 只按文案命中：含「中断问题 / interruptions」才隐藏，且同一节点只处理一次。
        // 只靠 id/class 猜结构不可靠：这条提示在不同实验组里分别渲染成
        // yt-notification-action-renderer / ytd-snackbar / tp-yt-paper-toast，外层 id 也不一定是 #toast。
        // 改用 XPath 按**文案**定位（浏览器原生实现，比 JS 全量遍历快得多），再向上找「像提示条」的祖先。
        // 注意排除 style/script：我们自己的样式表注释里就写着「有中断问题?」，
        // 不排除的话 XPath 每次都会先命中 <style>，白白浪费匹配名额。
        const 中断文案XPath = "//*[not(self::style) and not(self::script)][contains(text(),'中断问题') or contains(text(),'Interruptions') or contains(text(),'interruptions')]";

        // 向上找「像提示条」的容器，取**最外层**的那个匹配（内层往往是文字节点本身，
        // 只藏文字会留下一个白底空壳——用户看到的就是那种「白框里一行字」）。
        // 找不到就返回 null：宁可漏掉一条提示，也绝不因为误判把正常内容藏了。
        function 找提示容器(起点) {
            let 最佳 = null;
            let 当前 = 起点;
            for (let 层 = 0; 层 < 6 && 当前 && 当前 !== document.body && 当前 !== document.documentElement; 层++) {
                const 标识 = String(当前.tagName || '') + ' ' + String(当前.id || '') + ' ' +
                    String(typeof 当前.className === 'string' ? 当前.className : '') + ' ' +
                    String(当前.getAttribute ? (当前.getAttribute('role') || '') : '');
                if (/toast|snackbar|notification|alert/i.test(标识)) 最佳 = 当前;
                当前 = 当前.parentElement;
            }
            // 最高层匹配到的就是文字节点本身时，再往上带一层，把气泡外壳一起藏掉
            if (最佳 && 最佳 === 起点 && 起点.parentElement) 最佳 = 起点.parentElement;
            return 最佳;
        }

        let 提示扫描上次 = 0;

        function 隐藏中断提示() {
            // 全文档 XPath 扫描 ~几毫秒，跑 2Hz 纯属浪费；提示会停留好几秒，1s 扫一次足够
            const 扫描时刻 = Date.now();
            if (扫描时刻 - 提示扫描上次 < 1000) return;
            提示扫描上次 = 扫描时刻;

            let 处理数 = 0;
            try {
                if (!document.body) return;

                // ① 首选按文案定位（浏览器原生 XPath 实现，比 JS 全量遍历快得多）
                try {
                    const 结果 = document.evaluate(中断文案XPath, document, null, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null);
                    for (let i = 0; i < 结果.snapshotLength && 处理数 < 5; i++) {
                        const 节点 = 结果.snapshotItem(i);
                        if (!节点 || 节点.__nsMuted) continue;
                        节点.__nsMuted = true;
                        const 目标 = 找提示容器(节点);
                        if (目标) {
                            目标.__nsMuted = true;
                            隐藏节点(目标);
                            处理数++;
                        }
                    }
                } catch (e) { }

                // ② 兜底：文字被拆进多个内联节点时 XPath 的 text() 抓不到，
                //    这时退化为「在已知的提示容器里找包含该文案的那一个」——候选集很小，代价可忽略。
                if (处理数 === 0) {
                    const 候选 = document.querySelectorAll('#toast, tp-yt-paper-toast, ytd-snackbar, [id*="toast" i], [class*="toast" i], [class*="snackbar" i]');
                    候选.forEach(function (节点) {
                        if (!节点 || 节点.__nsMuted) return;
                        const 文本 = 节点.innerText || '';
                        if (!/中断问题|interruptions?/i.test(文本)) return;
                        节点.__nsMuted = true;
                        隐藏节点(节点);
                        处理数++;
                    });
                }

                if (处理数 > 0) logInfo('已隐藏「有中断问题?」提示 ×' + 处理数);
            } catch (e) { }
        }

        // ===== 错误屏静默窗的收尾 =====
        // 静默标记在 document-start 就打上了，这里负责判断「真的该显示错误吗」：
        // 只有「状态 ERROR + 没有任何流」且已经等过 6 秒，才把标记撤掉让原生错误屏露出来
        // （版权/地区/私享/会员限定都属于这种）。只要还有流，就说明是广告拦截式封禁，继续静默。
        function 检查静默标记() {
            try {
                if (!document.documentElement.hasAttribute('data-ns-quiet')) return;
                // 0.11.2：静默硬超时兜底。
                // 旧版只在「status=ERROR 且无流且已过 6 秒」时撤标记，其余形态全部提前 return——
                // 一旦播放器手里的状态被就地翻转成 OK（救援巡检的活对象翻转）、或处于其它非 ERROR
                // 形态，这里就永远不撤，错误屏被 1141-1145 行的 CSS 无限藏死，又是一条沉默黑屏通路。
                // 这里加一道与状态无关的硬期限：静默超过 15 秒且媒体仍未挂上就强制放行。
                // 媒体已就绪时不撤：那种场景即使有旧错误屏残留，也应交给 data-ns-recovered 的 CSS
                // 继续压着，避免「画面已经在播、错误屏闪回来」。
                if (Date.now() - 页面起始时间 > 15000) {
                    const 兜底视频 = document.querySelector('#movie_player video') || document.querySelector('video');
                    if (!媒体已就绪(兜底视频)) {
                        document.documentElement.removeAttribute('data-ns-quiet');
                        logInfo('静默标记已超过 15 秒且媒体未就绪，强制放行错误提示');
                        return;
                    }
                }
                const 播放器 = document.querySelector('#movie_player');
                if (!播放器 || typeof 播放器.getPlayerResponse !== 'function') return;
                let 响应 = null;
                try { 响应 = 播放器.getPlayerResponse(); } catch (e) { return; }
                const 状态 = 响应 && 响应.playabilityStatus;
                if (!状态 || 状态.status !== 'ERROR') return;
                const 流 = 响应.streamingData;
                const 有流 = !!(流 && ((流.adaptiveFormats && 流.adaptiveFormats.length) || (流.formats && 流.formats.length)));
                if (有流) return;
                if (Date.now() - 页面起始时间 < 6000) return;
                document.documentElement.removeAttribute('data-ns-quiet');
                logInfo('确认是真实播放错误（无流），已恢复正常错误提示');
            } catch (e) { }
        }

        // ===== 播放器救援状态机（0.10.9）=====
        // 现象：页面加载完停在「未开始」，中间只有一个大播放按钮；点它之后控制条出来了、
        //       左边变成暂停图标（说明状态已进 playing），但进度是 0:00 / 0:00，画面全黑、无声无画；
        //       只有手动 F5 才有概率恢复，而且偶发。
        // 为什么旧实现救不回来（三条都有实打实的代码证据）：
        //   ① 「空载救援次数 >= 2」是整页永久封顶，而 4 秒计时从脚本初始化就开始跑。
        //      用户先发十几秒呆再点播放时，两次机会早在 t≈4s / t≈8s 就被「无人交互的空等」烧光了，
        //      于是「点击播放」这唯一的用户意图再也触发不了任何救援 —— 只能靠 F5。这是主因。
        //   ② loadVideoById(id, 0) 是「加载并自动播放」：没有用户手势时会被 autoplay 策略拦下播放，
        //      可播放器已经被推进到 playing —— 正好就是「控件出来了、还是 0:00 黑屏」那一态。
        //      而且同一个 videoId 再 load 一次，播放器可能只走「已加载同一视频 → 仅 seek」分支，等于没做事。
        //   ③ 调完就当「已尽力」，从不回读 video.readyState / networkState / duration，
        //      于是分不清「没重载」和「重载了但服务端给的流也是坏的」，也就没有升级手段。
        // 新语义：一台状态机、四级阶梯、每级每视频只做一次、级间留 2.8 秒回读验证、成功即清零。
        //   阶段 0 待命 → ①软复位（不耗请求）→ ②预载/重载（无交互用 cue，有交互用 load）
        //   → ③换加载路径（loadVideoByPlayerVars）→ ④替用户按一次 F5（sessionStorage 记账防循环）
        //   → ⑤放弃：撤掉静默/隐藏标记，把 YouTube 自己的错误提示放出来（不许留沉默的黑框）。
        // 为什么不永久封顶：次数上限只防「脚本自己发疯」；用户点播放时必须能重新拿到救援机会，
        // 所以「放弃」也是可逆的——用户再点一次播放，就重新开放一次机会（交互重试，只给一次）。
        const 救援全局上限 = 4;           // 自动路径最多动作 4 次（正好等于阶梯级数）
        const 救援退避毫秒 = 2800;        // 级间退避：留出回读 readyState 的时间，避免自己打断自己
        const 软复位退避毫秒 = 600;       // ① 之后只需 600ms：它不产生请求，没有可验证的结果
        const 静默等待阈值 = 11000;       // 无用户交互先等 11 秒：正常起播/冷启缓冲都不该被打断
        const 交互等待阈值 = 2500;        // 用户点过播放后 2.5 秒仍空载才动手：既是即时反馈，又避开正常起播窗口
        const 放弃等待阈值 = 20000;       // 空载持续 20 秒才允许走到「自动刷新 / 放弃」
        const 重拉锁窗口 = 2500;          // 跨函数的重拉动互斥窗口（可播性自愈 与本状态机共用）
        const 自动刷新记账前缀 = 'nextshield_autoreload_';
        const 自动刷新限制毫秒 = 120000;  // 同一视频 120 秒内只允许自动刷新一次

        let 用户已交互 = false;   // 用户是否在播放器区域（或点了视频链接）表达过「我要播放」
        let 用户交互时间 = 0;
        let 空载起始时间 = 0;     // 只在「前台可见 + 判定空载」时累计
        let 视频元素引用 = null;  // 上一次看到的 <video>：元素被重建时用来丢弃旧计时
        let 救援阶段 = 0;         // 0 待命 / 1 软复位 / 2 预载重载 / 3 换路径 / 4 自动刷新 / 5 已放弃
        let 救援上次时间 = 0;     // 上一次救援动作的时间（级间退避用）
        let 救援总次数 = 0;
        let 救援成功 = false;     // 本视频是否已因救援恢复过（诊断 + 成功只提示一次）
        let 救援失败 = false;     // 阶梯用尽仍空载
        let 自动刷新已用 = false; // 本页是否已触发过自动刷新
        let 交互重试已用 = false; // 「放弃后用户又点播放」只额外给一次机会，避免来回死循环
        let 曾见阻断 = false;     // 本视频是否出现过「status=ERROR 但有流」（硬负信号，用于允许「放弃」）
        let 曾见播放态 = false;   // 0.11.0：播放器是否给出过 state=1(playing)/3(buffering) 但媒体仍未挂上。
                                  // 为什么需要它：state=1/3 只能由播放请求产生（自动播放被策略拦下时是 -1/5），
                                  // 所以这是比 DOM 点击更可靠的「用户要播放」证据——插层等未知覆盖层把点击
                                  // 吃掉、交互监听漏记时，靠它照样能让救援走 load / 放行刷新 / 允许放弃，
                                  // 杜绝「永不放弃的永久黑屏」。清零点与 曾见阻断 对齐：视频重建、导航重置、
                                  // 救援成功恢复、交互重试拉起。
        // 0.11.1：硬不可播（服务端明说 ERROR、且一个流都没有、文案还不是广告拦截墙）。
        // 为什么必须单独立一台状态：这类视频（地区限制 / 已下架 / 私享 / 会员限定）在旧实现眼里
        // 与「空载」长得一模一样——state=3、readyState=0、networkState=0，于是 11 秒后照常走阶梯，
        // ② cue/load、③ loadVideoByPlayerVars 反复把 YouTube 自己正在渲染的错误屏冲掉，
        // 最后把 video 钉成 visibility:visible，用户看到的就是一个没有任何提示的纯黑框。
        // 这类视频救不回来（服务端根本没给流），正确做法是**停止救援、把真实错误交还给用户**。
        let 硬不可播 = false;       // 当前处于「硬不可播」态：跳过救援阶梯，只维持真实错误可见
                                    // 不做成永久封顶：每轮巡检都会重读 playerResponse，用户点播放后
                                    // 只要服务端这次给了可播响应，这里立刻回落为 false 并恢复正常流程。
        let 硬不可播已提示视频 = ''; // 已经弹过「无法播放」的 videoId。为什么按 ID 而不是布尔开关：
                                     // 首屏渲染完 YouTube 自己会发一次 yt-navigate-finish → 页面导航重置，
                                     // 布尔开关会被那次导航顺手清掉，于是同一条视频弹两遍（实测就是两遍）。
                                     // 按 ID 记账天然免疫「同一条视频被重复初始化」，换视频时 ID 变了自然会再提示。
        let 硬不可播原因 = '';      // 服务端给出的错误文案（playabilityStatus.reason），仅用于日志与通知
        let 阻断日志上次 = 0;     // 阻断日志去抖：播放器若反复给出新的 ERROR 响应，别把控制台刷爆
        let 重拉锁时间 = 0;       // 任何 loadVideoById / cueVideoById 类动作的最后时间
        let 交互监听已装 = false;

        // 跨函数的重拉动互斥：可播性自愈 与本状态机共用一把锁，保证任意 2.5 秒窗口内
        // 只会发生一次 loadVideoById —— 旧版三个自愈函数同 tick 各调一次，把对方的加载全打断了。
        function 可取重拉锁(现在) {
            return !(重拉锁时间 && 现在 - 重拉锁时间 < 重拉锁窗口);
        }

        function 取视频元素() {
            try {
                return document.querySelector('#movie_player video') || document.querySelector('video');
            } catch (e) {
                return null;
            }
        }

        function 取播放状态(播放器) {
            try {
                return (播放器 && typeof 播放器.getPlayerState === 'function') ? 播放器.getPlayerState() : -1;
            } catch (e) {
                return -1;
            }
        }

        // 媒体「真的挂上了」的判据：三者任一成立即可。
        // 为什么不把 readyState >= 1 直接当成功：HAVE_METADATA 只说明拿到了时长信息，
        // 而本 Bug 的形态恰好是「按钮点了、时长仍 0:00」——那条路径上 readyState 可能已是 1、
        // duration 却是 0，只看 readyState 会误判成「已经好了」，于是什么也不做。
        function 媒体已就绪(视频) {
            if (!视频) return false;
            try {
                if (视频.currentTime > 0) return true;
                const 时长 = 视频.duration;
                // 0.11.2：直播（时长 Infinity）不能只看时长就判就绪——被节流/被墙卡住的直播同样
                // 是「duration=Infinity、readyState=0、一帧都没渲染」。旧版在这里直接 return true，
                // 等于宣布「已恢复」：救援全程待命、giveup 永远到不了，错误屏又被静默/解封 CSS
                // 压着 = 直播形态的永久沉默黑屏。与下面有限时长同标准：真出了画面才算数。
                if (时长 === Infinity) return 视频.readyState >= 2;
                // 0.11.0 补充修复：duration 来自首屏元数据，不等于数据真的到位。实测把全部
                // googlevideo 流请求拦掉后，播放器是「有总时长（如 19s）、readyState 恒为
                // HAVE_NOTHING(0)、0:00 卡住、画面全黑」——旧版「有 duration 就算就绪」把这种
                // 真空载形态误判成已恢复，巡检直接 return，救援全程待命、曾见播放态 也永远
                // 置不了位。真正能出画面必然到 HAVE_CURRENT_DATA(2) 以上，所以这里必须验
                // readyState：有 duration 只负责排除「元数据都没拿到」的更早阶段。
                if (Number.isFinite(时长) && 时长 > 0.5) return 视频.readyState >= 2;
                if (视频.readyState >= 2) return true;         // HAVE_CURRENT_DATA：已经能出画面
            } catch (e) { }
            return false;
        }

        // 只认「ERROR 但带流」这一种：流是给的、状态是挡的。
        // 必须与空载救援分开判断——真不可播放（版权/地区/私享）根本不带流，一起救会把真错误藏掉。
        function 读取播放阻断(播放器) {
            const 结果 = { 有阻断: false, 响应: null };
            try {
                if (!播放器 || typeof 播放器.getPlayerResponse !== 'function') return 结果;
                const 响应 = 播放器.getPlayerResponse();
                const 状态 = 响应 && 响应.playabilityStatus;
                if (!状态 || 状态.status !== 'ERROR') return 结果;
                const 流 = 响应.streamingData;
                const 有流 = !!(流 && ((流.adaptiveFormats && 流.adaptiveFormats.length) || (流.formats && 流.formats.length)));
                if (!有流) return 结果;
                结果.有阻断 = true;
                结果.响应 = 响应;
            } catch (e) { }
            return 结果;
        }

        // 0.11.1：与上面**恰好互补**的一种 ERROR —— 无流、且不是广告拦截墙。
        // 三个条件必须同时成立，少一个都会误伤：
        //   ① status === 'ERROR'：只有服务端明确报错才算，普通空载（status 仍是 OK/无响应）走阶梯救援；
        //   ② 无流：有流说明媒体是给的（墙的形态），必须留给 读取播放阻断 去解封，
        //      若在这里截胡，会把本来能播的会话按「无法播放」处理，这是最严重的回归方向；
        //   ③ 文案不匹配 检测载荷文本正则：广告拦截墙偶尔也可能暂时没有流（首帧响应里 streamingData
        //      还没填），文案判断是它唯一的兜底证据，命中就一律交回原流程。
        // 取响应的方式刻意与 读取播放阻断 完全一致（播放器上的 getPlayerResponse），不另造 API 访问路径。
        function 读取硬不可播(播放器) {
            const 结果 = { 是硬不可播: false, 原因: '' };
            try {
                if (!播放器 || typeof 播放器.getPlayerResponse !== 'function') return 结果;
                const 响应 = 播放器.getPlayerResponse();
                const 状态 = 响应 && 响应.playabilityStatus;
                if (!状态 || 状态.status !== 'ERROR') return 结果;
                const 流 = 响应.streamingData;
                const 有流 = !!(流 && ((流.adaptiveFormats && 流.adaptiveFormats.length) || (流.formats && 流.formats.length)));
                if (有流) return 结果;
                // 文案两个来源都看：reason 是给用户看的一句「此视频不能观看」，
                // errorScreen 是墙的结构化证据（含 enforcement 等字段）。任一处命中广告拦截语义就放行。
                let 文本 = '';
                try {
                    const 原因 = (状态.reason === undefined || 状态.reason === null) ? '' : String(状态.reason);
                    文本 = 原因 + ' ' + JSON.stringify(状态.errorScreen || {});
                } catch (e) {
                    文本 = '';
                }
                if (检测载荷文本正则.test(文本)) return 结果;
                结果.是硬不可播 = true;
                try {
                    结果.原因 = (状态.reason === undefined || 状态.reason === null) ? '' : String(状态.reason).trim();
                } catch (e) {
                    结果.原因 = '';
                }
                // 文案可能很长（YouTube 偶尔把整段说明塞进 reason），截断后再进日志/通知
                if (结果.原因.length > 60) 结果.原因 = 结果.原因.slice(0, 60) + '…';
            } catch (e) { }
            return 结果;
        }

        function 取视频ID(播放器) {
            let 视频ID = '';
            try {
                const 数据 = (播放器 && typeof 播放器.getVideoData === 'function') ? 播放器.getVideoData() : null;
                视频ID = (数据 && 数据.video_id) || '';
            } catch (e) {
                视频ID = '';
            }
            if (视频ID) return 视频ID;
            try { 视频ID = new URLSearchParams(location.search).get('v') || ''; } catch (e) { 视频ID = ''; }
            return 视频ID;
        }

        // 位置：优先 video.currentTime（最真实），退回播放器进度；统一取整秒。
        // 旧实现固定传 0，用户已经看过的进度就白丢了。
        function 取播放位置(播放器, 视频) {
            let 位置 = 0;
            try {
                if (视频 && Number.isFinite(视频.currentTime) && 视频.currentTime > 0) 位置 = 视频.currentTime;
            } catch (e) { }
            if (!(位置 > 0)) {
                try {
                    const 进度 = (播放器 && typeof 播放器.getProgressState === 'function') ? 播放器.getProgressState() : null;
                    if (进度 && Number.isFinite(进度.current) && 进度.current > 0) 位置 = 进度.current;
                } catch (e) { }
            }
            return Math.max(0, Math.floor(位置));
        }

        // 统一用「对象参数」形式：数组形式在站点播放器上会丢掉 startSeconds（实测位置被重置到 0）。
        // 方式 cue = 只预载不自动播放（无用户手势时的安全姿势，不会产出「playing 但 0:00」）。
        function 调播放器加载(播放器, 方式, 视频ID, 位置) {
            if (!播放器 || !视频ID) return false;
            try {
                if (方式 === 'cue' && typeof 播放器.cueVideoById === 'function') {
                    播放器.cueVideoById({ videoId: 视频ID, startSeconds: 位置 });
                    return true;
                }
                if (typeof 播放器.loadVideoById === 'function') {
                    播放器.loadVideoById({ videoId: 视频ID, startSeconds: 位置 });
                    return true;
                }
                // 极端情况：两个 API 都不在 → 退回 playerVars 形式（存在就试）
                if (typeof 播放器.loadVideoByPlayerVars === 'function') {
                    播放器.loadVideoByPlayerVars({ videoId: 视频ID, start: 位置, autoplay: 0 });
                    return true;
                }
            } catch (e) {
                logWarn('播放器加载调用失败（' + 方式 + '）:', e && e.message);
            }
            return false;
        }

        // 第①级：只做「不耗请求、不动播放状态」的 DOM/属性清理。
        // 错误态残留的类/属性/内联样式会一直按「无媒体」渲染，先把它们清掉，后面几级重载出来的
        // 画面才有机会显示。
        // 这里刻意不调 pauseVideo()：①的触发门槛是「用户点过播放 2.5 秒仍空载」，而慢网络下正常起播
        // 到 duration > 0.5 常常要 2-4 秒——此时 pause 一下等于把本来能播的视频打断，随后②再 load
        // 重开，既多花一个请求又很难一次成功。真正的播放状态重置交给②的 cue/load，它们自己会接管。
        function 执行软复位(播放器, 视频) {
            try {
                const 类表 = 播放器.classList;
                if (类表) {
                    if (类表.contains('ytp-error')) 类表.remove('ytp-error');
                    if (类表.contains('ytp-transparent')) 类表.remove('ytp-transparent');
                    类表.remove('ytp-hide-controls');
                }
            } catch (e) { }
            try {
                const 观看区 = document.querySelector('ytd-watch-flexy');
                if (观看区 && 观看区.hasAttribute('player-unavailable')) 观看区.removeAttribute('player-unavailable');
            } catch (e) { }
            try {
                const 容器 = document.querySelector('#player-container');
                if (容器 && 容器.hasAttribute('hidden')) 容器.removeAttribute('hidden');
            } catch (e) { }
            // 错误态会把 video 打成 visibility:hidden（有声音没画面的元凶），内联样式得手动还原
            try {
                if (视频 && 视频.style) {
                    if (视频.style.visibility === 'hidden') 视频.style.visibility = 'visible';
                    if (视频.style.display === 'none') 视频.style.display = 'block';
                }
            } catch (e) { }
        }

        // 第④级：替用户按一次 F5。
        // 用户已经证明「整页刷新有时能救」——说明重新走一次 watch 页初始化确实有效，只是没人帮他做。
        // 但刷新是最重的手段，必须防循环：sessionStorage 按 videoId 记账，120 秒内只允许刷一次。
        function 触发自动刷新(视频ID) {
            try {
                if (自动刷新已用 || !视频ID) return false;
                const 键 = 自动刷新记账前缀 + 视频ID;
                const 现在 = Date.now();
                let 上次 = 0;
                try { 上次 = Number(sessionStorage.getItem(键) || 0) || 0; } catch (e) { 上次 = 0; }
                if (上次 && 现在 - 上次 < 自动刷新限制毫秒) {
                    logWarn('该视频 ' + Math.round((现在 - 上次) / 1000) + ' 秒前已自动刷新过一次，不再刷新（防循环）');
                    return false;
                }
                // 记账必须赶在 reload 之前：reload 之后脚本会重跑，只能靠 sessionStorage 记住「已经刷过了」
                try {
                    sessionStorage.setItem(键, String(现在));
                } catch (e) {
                    logWarn('sessionStorage 不可用，放弃自动刷新（宁可让用户看到错误，也不要刷新死循环）:', e && e.message);
                    return false;
                }
                自动刷新已用 = true;
                logWarn('播放器救援阶梯全部失败，800ms 后自动刷新一次（视频 ' + 视频ID + '）');
                显示通知('播放器加载失败，正在自动刷新一次…', 'warning', 4000);
                setTimeout(function () {
                    try { location.reload(); } catch (e) { logWarn('location.reload 失败:', e && e.message); }
                }, 800);
                return true;
            } catch (e) {
                logWarn('自动刷新调度异常，降级为不刷新:', e && e.message);
                return false;
            }
        }

        // 第⑤级：放弃要「说实话」。
        // 这是本 Bug 里最伤体验的一环：一旦 data-ns-quiet / data-ns-recovered 挂上，即使所有救援都失败，
        // YouTube 的真实提示（出了点问题 / 地区限制 / 会员限定）也被 CSS 永久藏死，
        // 用户面对的是一个永远沉默的黑框，连「为什么」都看不到。这里补一条「救援彻底失败」的通路，
        // 注意 检查静默标记() 的既有逻辑（真错误才放开）保持不动，两套通路互不影响。
        function 进入救援放弃(播放器, 视频, 现在) {
            const 首次放弃 = !救援失败;
            救援阶段 = 5;
            救援失败 = true;
            // 每轮都撤：网络层可能又把 data-ns-recovered 打回来，而这一态下必须让原始错误可见
            try { document.documentElement.removeAttribute('data-ns-quiet'); } catch (e) { }
            try { document.documentElement.removeAttribute('data-ns-recovered'); } catch (e) { }
            try { document.documentElement.setAttribute('data-ns-giveup', '1'); } catch (e) { }
            // 0.11.2：放弃时也把布局封锁解除。
            // 墙/错误态可能给 ytd-watch-flexy 留着 player-unavailable（整行宽黑屏布局），
            // giveup 的 CSS 只负责让错误提示可见、管不了布局——不解除的话用户看到的仍是
            // 「提示被压在整行宽黑底里」甚至纯黑。解除播放器封禁() 在这一态下是安全的：
            // 媒体未就绪 → 不会 playVideo；救援阶段已到 5 → 不会再插手 cue/load。
            try { 解除播放器封禁(); } catch (e) { }
            if (!首次放弃) return;
            logWarn('播放器救援阶梯已用尽且仍无可用媒体（位置 ' + 取播放位置(播放器, 视频) + 's），改为显示 YouTube 原始错误提示');
            显示通知('播放器无法加载，已显示 YouTube 原始错误信息', 'warning', 5000);
            try { 更新信标('⚠ 播放器加载失败（已放出原始错误）', true); } catch (e) { }
        }

        // 0.11.1：硬不可播的处置口——**不进阶梯、不刷新、只说实话**。
        // 与 进入救援放弃 的区别只有两点，但都是关键的：
        //   ① 不消耗自动刷新配额、不写 sessionStorage 记账：这类视频刷新一万次也一样不可播，
        //      刷一次反而是纯伤害（用户被强行跳一次页），也会把配额从「真的能救的视频」上占掉；
        //   ② 不置 救援失败 / 救援阶段：那是「阶梯走完仍失败」的记账，这里根本没走阶梯，
        //      置了会让 媒体已就绪 的收尾误报「放弃后自行恢复」，也会干扰用户点击后的重新判定。
        // 视觉上复用 进入救援放弃 的那套标记语义（撤 quiet / 撤 recovered / 打 giveup），
        // CSS 侧 1193-1199 行已保证 giveup 下错误屏 visibility/opacity 可见。
        function 进入硬不可播(播放器, 视频, 原因) {
            硬不可播 = true;
            硬不可播原因 = 原因 || '';
            // 空载计时清零：这一态下的「空载」不是「待救援」，继续累计毫无意义，
            // 而且等它累到 20 秒会让下面那条「阶梯>=3 且空载超 20 秒」的兜底分支有机可乘。
            空载起始时间 = 0;
            // 每轮都撤：网络层随时可能又把 data-ns-recovered 打回来（那是「已解封」的语义，
            // 一旦留着，CSS 会把错误屏 display:none 掉，我们又回到沉默黑框）
            try { document.documentElement.removeAttribute('data-ns-quiet'); } catch (e) { }
            try { document.documentElement.removeAttribute('data-ns-recovered'); } catch (e) { }
            try { document.documentElement.setAttribute('data-ns-giveup', '1'); } catch (e) { }
            // 0.11.2：与 进入救援放弃 同理——把整行宽的封锁布局放开，让 YouTube 的真实错误
            // 提示能占回播放器区域，而不是压成一块沉默的纯黑。硬不可播态下媒体必然未就绪、
            // 救援阶段为 0 但本函数不会走 cue 分支（cue 只在 解除播放器封禁 内部、由
            // 救援阶段===0 且重拉锁放行时触发——这里是硬不可播，读取硬不可播 已经确认无流，
            // 即便 cue 了也只会回到同一错误屏，为避免无意义重拉，直接用属性级解除）。
            try {
                document.documentElement.setAttribute('data-ns-unblocked', '1');
                const 观看区 = document.querySelector('ytd-watch-flexy');
                if (观看区 && 观看区.hasAttribute('player-unavailable')) 观看区.removeAttribute('player-unavailable');
                const 播放器容器 = document.querySelector('#player-container');
                if (播放器容器 && 播放器容器.hasAttribute('hidden')) 播放器容器.removeAttribute('hidden');
            } catch (e) { }
            // 同一条视频只提示一次：巡检是 500ms 一轮，不去重会把通知刷爆。
            // 用 videoId 记账而不是布尔开关，才能扛住「首屏渲染完 YouTube 又发一次 yt-navigate-finish」
            // 这种同视频重复初始化（实测布尔开关会被导航重置清掉，导致同一条视频弹两遍）。
            const 当前视频 = 取视频ID(播放器) || '#无ID';
            if (硬不可播已提示视频 === 当前视频) return;
            硬不可播已提示视频 = 当前视频;
            const 补充 = 硬不可播原因 ? '：' + 硬不可播原因 : '';
            logWarn('判定为硬不可播（status=ERROR 且无任何流，文案非广告拦截墙' + 补充 + '，位置 ' +
                取播放位置(播放器, 视频) + 's），已停止救援阶梯并放出 YouTube 原始错误提示');
            显示通知('该视频无法播放（可能是地区限制或已下架）' + 补充, 'warning', 6000);
            try { 更新信标('⚠ 视频无法播放（已停止救援）', true); } catch (e) { }
        }

        // 阶梯执行：命中一级就动作并返回 true；返回 false 表示「这一轮没有可做的事」（退避/等交互/次数用完）。
        // 硬失败 = networkState === 3（NETWORK_NO_SOURCE）：媒体管线根本没有可用源，
        // 说明服务端给的流本身不可用，此时不要在同一级无限重试，直接升级手段。
        function 尝试升级救援(播放器, 视频, 现在, 视频ID, 位置, 空载持续, 硬失败) {
            if (救援总次数 >= 救援全局上限) return false;
            if (!视频ID) return false; // 拿不到 videoId 就无从救（例如不是 watch 页面），等放弃路径

            // ① 软复位：不耗请求，放最前面，也最不容易把本来能播的视频打断
            if (救援阶段 < 1) {
                救援阶段 = 1;
                救援上次时间 = 现在;
                救援总次数++;
                logWarn('播放器空载救援①软复位（state=' + 取播放状态(播放器) +
                    ' readyState=' + 视频.readyState + ' networkState=' + 视频.networkState +
                    ' 空载 ' + Math.round(空载持续 / 1000) + 's 交互=' + 用户已交互 + '）');
                执行软复位(播放器, 视频);
                return true;
            }

            // ② 预载 / 重载：无交互只 cue（不自动播放，避开 autoplay 拦截），已交互才 load。
            // 注意：这一级不因 networkState=NO_SOURCE 而跳过——「媒体管线根本没挂上源」恰恰是
            // 本 Bug 的主形态，正是这一级要修的东西。硬失败只用来决定「第②级之后要不要再试第③级」。
            if (救援阶段 < 2) {
                if (!可取重拉锁(现在)) return false;
                救援阶段 = 2;
                救援上次时间 = 现在;
                救援总次数++;
                重拉锁时间 = 现在;
                // 0.11.0：方式判定不再只看 用户已交互。插层等未知覆盖层会把点击吃掉导致漏记，
                // 而 曾见播放态（state=1/3）同样证明「用户要播放」——有手势在手，load 的自动播放
                // 能被放行，比 cue（只预载不播）更可能一次把媒体挂上，正好对症「0:00 黑屏」。
                const 方式 = (用户已交互 || 曾见播放态) ? 'load' : 'cue';
                logWarn('播放器空载救援②' + (方式 === 'load' ? '重载（loadVideoById）' : '预载（cueVideoById，不自动播放）') +
                    ' 视频 ' + 视频ID + ' 位置 ' + 位置 + 's');
                if (!调播放器加载(播放器, 方式, 视频ID, 位置)) logWarn('第②级调用未生效，等下一轮升级');
                return true;
            }

            // ③ 换加载路径：loadVideoById 在「同一个 videoId」上可能只做 seek，换条路重建一次请求。
            // 若第②级之后仍然 networkState=NO_SOURCE，说明服务端给的流本身不可用，换路径也救不回来，
            // 直接跳到第④级（而不是在同一级无限重试）。
            if (救援阶段 < 3) {
                if (硬失败) {
                    救援阶段 = 3;
                    救援上次时间 = 现在; // 重新起算退避，避免同一 tick 立刻走到刷新
                    logWarn('重载后仍无可用源（networkState=NO_SOURCE / duration 非正），跳过换加载路径，直接进入兜底级');
                } else {
                    if (!可取重拉锁(现在)) return false;
                    救援阶段 = 3;
                    救援上次时间 = 现在;
                    救援总次数++;
                    重拉锁时间 = 现在;
                    let 已调 = false;
                    try {
                        if (typeof 播放器.loadVideoByPlayerVars === 'function') {
                            播放器.loadVideoByPlayerVars({
                                videoId: 视频ID,
                                start: 位置,
                                // 0.11.0：与救援②同理，曾见播放态 也算「用户要播放」，autoplay 放行
                                autoplay: (用户已交互 || 曾见播放态) ? 1 : 0
                            });
                            已调 = true;
                        }
                    } catch (e) {
                        logWarn('第③级 loadVideoByPlayerVars 失败:', e && e.message);
                    }
                    logWarn('播放器空载救援③换加载路径 视频 ' + 视频ID + ' 位置 ' + 位置 + 's' + (已调 ? '' : '（本播放器没有该 API，跳过）'));
                    return true;
                }
            }

            // ④ 兜底：替用户按一次 F5。必须已有「用户要播放」的证据（点过播放 / 播放器进过 1|3 播放态 /
            //    出现过 ERROR 阻断——0.11.0 放宽，后两者是为了在交互漏记时也能放行），
            //    且空载已持续 20 秒以上，且前三级都试过。
            if (救援阶段 < 4) {
                if (!用户已交互 && !曾见播放态 && !曾见阻断) return false;
                if (空载持续 < 放弃等待阈值) return false;
                救援阶段 = 4;
                救援上次时间 = 现在;
                救援总次数++;
                // 记账挡住 / sessionStorage 不可用 → 返回 false，由调用方走放弃路径
                return 触发自动刷新(视频ID);
            }
            return false;
        }

        // ===== 播放器救援巡检（主循环唯一入口，替代旧的两个自愈函数）=====
        function 播放器救援巡检() {
            try {
                const 播放器 = document.querySelector('#movie_player');
                const 视频 = 取视频元素();

                // video 被重建（换源 / 换了新元素）→ 旧计时与旧阶段全部作废，但保留用户交互状态。
                // 判据里加了 isConnected：万一页面上同时存在两个 <video>（Shorts 播放器 + 主播放器），
                // 每轮取到的元素可能来回跳，那种情况不能重置计时，否则空载计时永远归零、救援永远不发生。
                if (视频 !== 视频元素引用) {
                    const 是真重建 = (!视频元素引用) || (视频元素引用.isConnected === false);
                    视频元素引用 = 视频;
                    if (是真重建) {
                        空载起始时间 = 0;
                        救援阶段 = 0;
                        救援上次时间 = 0;
                        曾见阻断 = false;
                        曾见播放态 = false; // 0.11.0：新元素 = 新媒体，旧的「进过播放态」证据随元素一并作废
                        // 0.11.1：硬不可播判定同属一条视频的结论，元素重建 = 换了媒体，必须作废。
                        // 否则从「不可播视频」切到「能播视频」时会因为旧标记一直被压着不救援（永久黑框）。
                        // 注意 硬不可播已提示视频 不在这里清：它按 videoId 记账，清掉会让同一条视频重复弹提示。
                        硬不可播 = false;
                        硬不可播原因 = '';
                        // 撤 giveup 的条件必须从「只有救援失败」放宽到「还挂着 giveup 属性」：
                        // 硬不可播 也会打这个标记，但它不置 救援失败。旧条件会让新视频的错误屏
                        // 一直按 giveup 规则可见（CSS 1193 行是 visibility:visible !important）。
                        if (救援失败 || document.documentElement.hasAttribute('data-ns-giveup')) {
                            救援失败 = false;
                            try { document.documentElement.removeAttribute('data-ns-giveup'); } catch (e) { }
                        }
                    }
                }
                if (!播放器 || !视频) { 空载起始时间 = 0; return; }

                // 阻断优先：status=ERROR 但有流 → 就地翻成 OK。这一步与「是否空载」无关，
                // 因为媒体可能已经挂上（duration 正常），但播放器手里那份 response 仍是 ERROR，
                // 它随时会被重读一次并再渲染错误屏。解除播放阻断 自身幂等，翻过一次就不再命中。
                // 注意：这一支受「违规弹窗处理」开关约束（属于反检测兜底），而下面的空载阶梯不受约束——
                // 空载是「媒体根本没挂上」，与是否做反检测处理无关，旧版 空播放器自愈 也是无条件跑的。
                const 阻断 = 选项.违规弹窗处理 ? 读取播放阻断(播放器) : { 有阻断: false, 响应: null };
                if (阻断.有阻断) {
                    曾见阻断 = true;
                    // 0.11.2：第二个参数 保留现场=true —— 这份响应是播放器实时持有的活对象，
                    // 只翻 status、保留 errorScreen/reason 原文并存档；对它删键等于销毁「唯一的
                    // 错误证据」，后续救援若失败，播放器连重新渲染真实错误的原料都没有了。
                    // 网络层路径（要序列化交回页面）仍然走删键，摘墙载荷的职责不变。
                    const 命中 = 解除播放阻断(阻断.响应, true);
                    // 播放器若每次都给出一份新的 ERROR 响应，这条日志会每轮刷一次，加 5 秒去抖
                    const 现在阻断 = Date.now();
                    if (命中 > 0 && 现在阻断 - 阻断日志上次 > 5000) {
                        阻断日志上次 = 现在阻断;
                        logWarn('播放被挡但媒体在（status=ERROR 且有流），已就地解封播放器响应');
                    }
                }

                // 已恢复：清零全部救援状态并撤掉「放弃」标记
                if (媒体已就绪(视频)) {
                    // 「曾进过放弃」也要算作需要收尾：放弃时我们撤掉了 data-ns-recovered，
                    // 于是 CSS 不再把 video/控件条钉回可见，清理错误态() 也因缺标记直接 return——
                    // 结果就是用户自己点了播放、媒体其实挂上了，却留下「有声无画 / 控件条整条消失」。
                    // 反过来，正常页面（阶段 0 且从未放弃）绝不能打这个标记：那会把控件条钉成永久常显。
                    const 曾放弃 = 救援失败 || document.documentElement.hasAttribute('data-ns-giveup');
                    if (救援阶段 > 0 || 曾放弃) {
                        救援成功 = true;
                        // 把「错误态留下的视觉残迹」交给既有机制收尾：data-ns-recovered 会让 CSS 把
                        // video / 控件条钉回可见，并让 清理错误态() 摘掉 ytp-error / ytp-transparent 并重算布局
                        try { document.documentElement.setAttribute('data-ns-recovered', '1'); } catch (e) { }
                        logOk('播放器已恢复（' + (救援阶段 === 5 ? '放弃后自行恢复' : '救援阶段 ' + 救援阶段 + ' 生效') +
                            '，累计动作 ' + 救援总次数 + ' 次）');
                        显示通知('播放器已恢复播放 ✅', 'success');
                        try { 更新信标('🛡️ v0.11.4 就绪', false); } catch (e) { }
                    }
                    空载起始时间 = 0;
                    救援阶段 = 0;
                    救援失败 = false;
                    曾见阻断 = false;
                    曾见播放态 = false; // 0.11.0：媒体已挂上，本次救援的「要播放」证据用完即清，不留到下一段
                    // 0.11.1：媒体真的挂上了，就说明服务端给的是可播的流 —— 硬不可播判定必然已作废，
                    // 顺手清掉，避免残留标记让下一次判定/切换视频时被旧结论影响。
                    硬不可播 = false;
                    硬不可播原因 = '';
                    try {
                        if (document.documentElement.hasAttribute('data-ns-giveup')) {
                            document.documentElement.removeAttribute('data-ns-giveup');
                        }
                    } catch (e) { }
                    return;
                }

                // ===== 0.11.1：硬不可播 —— 别再乱救了，把真实错误交还给用户 =====
                // 放在「媒体已就绪」之后：万一媒体其实挂上了（服务端恢复了、播放器换了一份响应），
                // 恢复分支优先级更高，不该被这条拦下来。
                // 放在所有空载门槛之前：这类视频 state=3 / readyState=0 / networkState=0，与「空载」
                // 无法区分，一旦让流程往下走，11 秒后必然开始 cue/load，把 YouTube 自己正在渲染的
                // 错误屏反复冲掉（就是用户看到的「整块纯黑、连错误提示都没有」）。
                const 硬判 = 读取硬不可播(播放器);
                if (硬判.是硬不可播) {
                    进入硬不可播(播放器, 视频, 硬判.原因);
                    return;
                }
                // 从「硬不可播」回落：播放器这次拿到的响应不再满足硬不可播条件
                // （常见两种：用户点了播放后服务端重给了可播响应；或者它变成了「ERROR 但有流」的墙形态，
                //  该交给 读取播放阻断 去就地解封）。必须主动撤掉 giveup——它会把错误屏钉成可见，
                // 盖在即将起播的画面上。
                // 注意 硬不可播已提示视频 不清：同一条视频不该再弹第二遍「无法播放」。
                if (硬不可播) {
                    硬不可播 = false;
                    硬不可播原因 = '';
                    try { document.documentElement.removeAttribute('data-ns-giveup'); } catch (e) { }
                    logInfo('已退出硬不可播态（本次响应不满足硬不可播条件），恢复正常救援流程');
                }

                // 排除 0(ended)：真的播完了不该救。
                // 0.11.0 补充：追加排除 5(cued)。cue 预载完成正是「有 metadata、无数据、还没播」
                // 的正常等待态——用户还没点播放，不能当空载救，否则每次页面加载 11 秒后都会被
                // 误 cue 一次。旧版这条态是靠「有 duration 就算媒体已就绪」的宽松判定暗中放过的；
                // 那条宽松判定修复后（有 duration 还得 readyState>=2），cued 态会露出真空载面目，
                // 必须在这里显式排除，语义不变但不再依赖误判。
                // 0.11.3 修正：cued 排除只对「健康的 cued」成立（readyState>=1，元数据已到）。
                // QA 实测 SPA 导航后存在「假 cued」：state=5 但 readyState=0/networkState=0/无 src，
                // 管线根本没挂上——这种态永远等不来媒体，旧排除让它直接 return（救援待命、
                // 40-90 秒黑屏无人管）。现在「假 cued」纳入空载计时，与节流自愈的形态 C 双保险。
                // 其余 -1/1/2/3 全部纳入——旧实现漏了 2(paused)：用户点完播放又暂停、
                // 而媒体始终没挂上，那种情况旧版永远救不到。
                const 巡检播放状态 = 取播放状态(播放器);
                if (巡检播放状态 === 0 || (巡检播放状态 === 5 && !管线空载(视频))) { 空载起始时间 = 0; return; }

                // 直播的 duration 恒为 Infinity，不能当空载（否则会一直救，且永远"救不好"）
                let 是直播 = false;
                try {
                    const 数据 = (typeof 播放器.getVideoData === 'function') ? 播放器.getVideoData() : null;
                    是直播 = !!(数据 && 数据.isLive);
                } catch (e) { }
                if (是直播 || 视频.duration === Infinity) { 空载起始时间 = 0; return; }

                // 0.11.0：用播放器状态推断播放意图。state=1(playing)/3(buffering) 只能由播放请求产生
                // （自动播放被策略拦下时是 -1/5，cued 已在上面显式排除），而本轮 媒体已就绪 已在
                // 更早的分支里排除——「播放器自认为在播、媒体却没挂上」正是本 Bug 的黑屏形态。
                // 此时置位 曾见播放态，让救援②敢用 load、④敢刷新、⑤敢放弃，
                // 交互即使被插层漏记也能被这里兜住。复用本 tick 已读的 巡检播放状态。
                if ((巡检播放状态 === 1 || 巡检播放状态 === 3) && !媒体已就绪(视频)) {
                    曾见播放态 = true;
                }

                const 硬失败 = (视频.networkState === 3); // NETWORK_NO_SOURCE

                // 0.11.4：后台放行收窄。旧规则「不可见一律 return」在受控/后台标签页里把救援
                // 整体冻死（QA Round 2：假 cued 空载 486s，救援阶段仍 0）。但正常后台缓冲
                // （networkState=2、数据在流）确实不该被救——旧顾虑「切回标签页时已经被救过好几轮」
                // 依然成立。收窄为：只有「管线空载」（无源，隐藏时也绝不会自己恢复）才在后台
                // 继续救援计时；其余后台形态保持旧规则原样返回。
                if (document.visibilityState !== 'visible' && !管线空载(视频)) return;
                const 现在 = Date.now();
                if (!空载起始时间) { 空载起始时间 = 现在; return; }

                const 空载持续 = 现在 - 空载起始时间;
                // 阻断是硬信号（服务端明说 ERROR，但我们确认流在），不值得等，直接进入阶梯。
                // buffering(3) 表示 YouTube 自己正在拉流，此时 duration 可能还没落定。
                // 若也按「点过播放 2.5 秒」就出手，会把本来能正常起播的视频重开一次
                // （实测：state=3、正常起播 4.5s，脚本 4.0s 就 load 了）。
                // 注意本 Bug 的第二态是 playing(1)/paused(2) + 0:00，不是 buffering，
                // 所以这道门槛不会削弱修复，只放过「真的在下载」的正常起播。
                // 但 曾见阻断 为真时仍走快路径：服务端已明说 ERROR，不该被拖到 11 秒。
                const 正在缓冲 = 巡检播放状态 === 3;
                const 有效阈值 = (正在缓冲 && !曾见阻断)
                    ? 静默等待阈值
                    // 0.11.0：曾见播放态 与 用户已交互 同权重——它就是「用户点了播放」的铁证
                    // （state=1/3 只能由播放请求产生），理应享受同样的 2.5 秒即时反馈窗口。
                    : ((用户已交互 || 曾见播放态) ? 交互等待阈值 : 静默等待阈值);
                if (!阻断.有阻断 && 空载持续 < 有效阈值) return;
                // 级间退避：②③④都会真的动请求/刷新，必须留够回读 readyState 的时间；
                // 但①只是纯 DOM 清理、不动播放状态，没有任何需要验证的结果——若也等满 2.8 秒，
                // 用户点完播放要干等近 4 秒才发出 loadVideoById，那正是本 Bug 要消灭的「点了没反应」。
                const 本级退避 = (救援阶段 === 1) ? 软复位退避毫秒 : 救援退避毫秒;
                if (救援上次时间 && 现在 - 救援上次时间 < 本级退避) return;

                // 已经排队了自动刷新：静待 reload 发生，别再折腾 DOM 与标记，也别再弹第二条通知
                if (自动刷新已用) return;

                // 已走到刷新级（或已放弃）
                if (救援阶段 >= 4) { 进入救援放弃(播放器, 视频, 现在); return; }

                const 视频ID = 取视频ID(播放器);
                const 位置 = 取播放位置(播放器, 视频);
                if (尝试升级救援(播放器, 视频, 现在, 视频ID, 位置, 空载持续, 硬失败)) return;

                // 阶梯里没有可做的事：可能是「缺用户交互，第④级不允许」，也可能是次数用完。
                // 只要前三级都试过且空载超过 20 秒，就必须放弃并放出原始错误——不许继续留黑框。
                // 但「放弃」必须有个负信号撑着，否则会误伤「页面正常、用户只是还没点播放」的情况
                // （那种页面本来就该是黑底大播放按钮，若我们弹一句「播放器无法加载」就是纯误报）：
                //   · 用户已经点过播放 —— 他明确要求播放，我们还放不出来，这就是失败；
                //   · 或播放器进过 1|3 播放态但媒体没挂上 —— 0.11.0 补记的「要播放」铁证，防交互漏记；
                //   · 或者本视频出现过 status=ERROR 且有流 —— 服务端/播放器明确报了错。
                if (救援阶段 >= 3 && 空载持续 >= 放弃等待阈值 && (用户已交互 || 曾见播放态 || 曾见阻断)) {
                    进入救援放弃(播放器, 视频, 现在);
                }
            } catch (e) {
                logWarn('播放器救援巡检异常:', e && e.message);
            }
        }

        // ===== 用户意图采集（决定「立刻救」还是「只预载」）=====
        // 为什么必须区分：autoplay 策略下，没有用户手势时 loadVideoById 的自动播放会被拦，
        // 而播放器已经被推进到 playing —— 那正是「点了播放、控件出来了、还是 0:00 黑屏」的形态。
        // 所以「无交互」只用 cueVideoById（只预载不播），「有交互」才用 loadVideoById。
        function 安装交互监听() {
            if (交互监听已装) return;
            交互监听已装 = true;
            // 播放器区域 + 「点了视频链接」两类：后者代表「我选了要看的视频」，同样是播放意图
            // 0.11.0：补充插层渲染器的自定义元素——实测黑屏复现时，用户点击的 target 正是覆盖在
            // 播放器上的 yt-player-interstitial-renderer 插层文本节点，旧选择器打不中它。
            const 播放意图选择器 = '#movie_player, ytd-player, #player-container, video, ' +
                '.html5-video-player, a[href*="/watch"], ytd-thumbnail, ' +
                'yt-player-interstitial-renderer, yt-interstitial-view-model';

            const 记一次交互 = function (事件) {
                try {
                    const 目标 = 事件 && 事件.target;
                    // 键盘只认播放类快捷键（空格 / K / J / L / M / 方向键），且焦点不在输入框里：
                    // 否则「在评论框里打字」会被误判成「用户点了播放」，进而把兜底刷新也放出来
                    let 是快捷键 = false;
                    if (事件.type === 'keydown') {
                        const 标签 = (目标 && 目标.tagName) ? String(目标.tagName).toLowerCase() : '';
                        const 在输入框 = (标签 === 'input' || 标签 === 'textarea' ||
                            (目标 && 目标.isContentEditable === true));
                        是快捷键 = !在输入框 && /^( |k|K|j|J|l|L|m|M|ArrowLeft|ArrowRight|ArrowUp|ArrowDown)$/
                            .test(String(事件.key || ''));
                    }
                    let 在播放区 = false;
                    if (目标 && typeof 目标.closest === 'function') {
                        在播放区 = !!目标.closest(播放意图选择器);
                    }
                    // 0.11.0 交互识别加固①：composedPath() 穿透 Shadow DOM / 插层。实测黑屏复现时，
                    // isTrusted 点击的 target 是 DIV.interstitialViewModelTextDescription，其祖先链走
                    // yt-interstitial-view-model，不在 #movie_player 子树内，closest 判 false →
                    // 「用户点了播放」被漏记 → 救援走无交互保守路径 → 永不放弃的永久黑屏。
                    // composedPath() 返回完整传播路径（含 Shadow DOM 内部节点），路径上任一节点
                    // 命中播放意图即算交互。这里只做证据收集，不改变键盘快捷键的既有判定。
                    if (!在播放区 && typeof 事件.composedPath === 'function') {
                        try {
                            const 路径 = 事件.composedPath() || [];
                            for (let i = 0; i < 路径.length; i++) {
                                const 节点 = 路径[i];
                                if (!节点) continue;
                                // 路径里混有 Element / Document / Window：先试 matches（Element 专属），
                                // 再试 closest（同样 Element 专属），逐节点 try 包住，类型不匹配不报错
                                if (typeof 节点.matches === 'function' && 节点.matches(播放意图选择器)) {
                                    在播放区 = true;
                                    break;
                                }
                                if (typeof 节点.closest === 'function' && 节点.closest(播放意图选择器)) {
                                    在播放区 = true;
                                    break;
                                }
                            }
                        } catch (e) { }
                    }
                    // 0.11.0 交互识别加固②：坐标兜底。未来再出现任何未知覆盖层（composedPath 与
                    // closest 都打不中）时，只要点击坐标落在播放器矩形内（向外扩 8px 容差），
                    // 同样记为播放意图。为什么放最后：键盘事件没有坐标（clientX 为 undefined，
                    // 缺失时直接跳过），且读 getBoundingClientRect 有成本，只在「前两层都没命中」
                    // 的少数点击上付出。querySelector 取不到播放器矩形时兜底自然不生效，不算失败。
                    if (!在播放区 && !是快捷键 &&
                        typeof 事件.clientX === 'number' && typeof 事件.clientY === 'number') {
                        try {
                            const 坐标容差 = 8;
                            const 播放器候选 = document.querySelectorAll('#movie_player, ytd-player');
                            for (let i = 0; i < 播放器候选.length; i++) {
                                const 矩形 = 播放器候选[i].getBoundingClientRect();
                                if (!矩形) continue;
                                if (事件.clientX >= 矩形.left - 坐标容差 && 事件.clientX <= 矩形.right + 坐标容差 &&
                                    事件.clientY >= 矩形.top - 坐标容差 && 事件.clientY <= 矩形.bottom + 坐标容差) {
                                    在播放区 = true;
                                    break;
                                }
                            }
                        } catch (e) { }
                    }
                    if (!在播放区 && !是快捷键) return;

                    用户已交互 = true;
                    用户交互时间 = Date.now();

                    // 0.11.1：硬不可播状态下用户仍主动点了播放 → 放开判定，让下一轮巡检重新读一次
                    // playerResponse 再判一次。为什么要「放开」而不是「直接在监听里判」：
                    // 判定逻辑只该有一处（读取硬不可播），这里只负责把状态机挪到「允许重新判定」的位置。
                    // 关键约束：不清 硬不可播已提示视频 —— 同一条视频弹过「无法播放」就不再重复打扰用户；
                    // 但 硬不可播 必须清，否则用户点一万次也永远进不到重新判定（不可逆的永久封顶）。
                    // 空载计时一并清零：万一这次服务端给了可播响应，救援要从这一刻重新起算，
                    // 而不是拿着「判定前」累计的 11 秒立刻触发一次无意义的 cue/load。
                    if (硬不可播) {
                        硬不可播 = false;
                        硬不可播原因 = '';
                        空载起始时间 = 0;
                        救援阶段 = 0;
                        救援上次时间 = 0;
                        重拉锁时间 = 0;
                        try { document.documentElement.removeAttribute('data-ns-giveup'); } catch (e) { }
                        logInfo('硬不可播状态下用户再次点了播放：重新判定一次服务端响应');
                    }

                    // 用户第一次表达播放意图：无论阶梯已经爬到哪一级，都退回②重来一次。
                    // 这一段是整个修复的关键路径，删掉它本 Bug 就回到原点，理由是：
                    //   · 无交互时②只能 cue（不自动播放），而 loadVideoById（有手势、autoplay 放行、
                    //     最可能一次成功的那条路）从头到尾没被执行过；
                    //   · 若阶梯已经爬到③，下一轮就只剩「④自动刷新 / ⑤放弃」，用户这次点击等于被白白浪费；
                    //   · 若阶段已到 4/5（刷新已排队或已放弃），同样需要退回重试（阶段 >= 2 已覆盖 4/5）。
                    // 退回 1 而不是 0：1 = 「①已完成、下一级就是②」，于是用户点完的第一次巡检就直接发出
                    // loadVideoById，不必再等一个 2.8 秒退避周期。①的 DOM 清理在更早的轮次已经做过，
                    // 这里不重复；万一这期间 YouTube 又把 ytp-error / visibility:hidden 挂回来，
                    // 救援成功时的 data-ns-recovered + 清理错误态() 会一并抹掉。
                    if (救援阶段 >= 2 && !交互重试已用) {
                        交互重试已用 = true;
                        救援阶段 = 1;                                        // 退回②之前（①视为已完成），让②用 load 重跑
                        救援总次数 = Math.min(救援总次数, 救援全局上限 - 2);  // 给①和②留出额度（②必须能跑到）
                        救援失败 = false;
                        曾见播放态 = false; // 0.11.0：本次点击本身就是更强的意图证据（用户已交互已置位），
                                            // 旧的播放态证据用完即清，避免残留到后续阶段造成跨段误判
                        救援上次时间 = 0;                                    // 免退避，立刻可动作
                        重拉锁时间 = 0;   // 锁也要放：否则②会被「2.5 秒内不重复加载」的互斥窗口挡住，
                                          // 用户点击到真正发出 load 会拖成 2 秒以上，与本段「立刻可动作」的意图矛盾。
                                          // ② 一旦调用会立刻回填 重拉锁时间，所以这里放开不会造成连发。
                        try { document.documentElement.removeAttribute('data-ns-giveup'); } catch (e) { }
                        logInfo('用户点了播放：把救援退回②重试（本次可用 loadVideoById 自动播放）');
                    }
                } catch (e) { }
            };

            try {
                document.addEventListener('pointerdown', 记一次交互, true);
                document.addEventListener('click', 记一次交互, true);
                document.addEventListener('keydown', 记一次交互, true);
            } catch (e) {
                logWarn('用户交互监听安装失败:', e && e.message);
            }
        }

        // ===== YouTube SPA 切换视频后重置一次性状态 =====
        function 页面导航重置() {
            画质已提升 = false; // 新视频需要重新提升画质
            已绑定播放器 = null;
            违规弹窗处理次数 = 0; // 换视频等于换页，墙的处理次数重新计
            违规弹窗上次时间 = 0;
            已解锁墙节点 = null;   // 新页面会渲染新的墙节点
            原错误存档 = null;     // 0.11.2：换视频 = 换响应，旧视频活对象翻转的错误存档随之作废
            try { document.documentElement.removeAttribute('data-ns-recovered'); } catch (e) { }
            重拉次数 = 0;          // 新视频重新给 8 次重拉机会
            重拉上次时间 = 0;
            重拉成功次数 = 0;      // 0.11.2：成功回读计数一并作废
            重拉验证中 = false;    // 0.11.2：上一个视频的回读验证作废
            重拉用尽已提示 = false;// 0.11.2：换视频后允许再次诚实提示
            卡死起始时间 = 0;
            管线空载起始时间 = 0;  // 0.11.3：上一个视频的「管线空载」计时一并作废
            重拉锁时间 = 0;
            // 0.10.9：播放器救援状态机整体复位。换视频等于换了媒体，旧视频的阶段/计数/计时全都无意义；
            // 旧版漏了复位（阻断救援次数 / 阻断救援上次 / 空载上次时间），于是第二次切视频时救援直接撞上限。
            救援阶段 = 0;
            救援上次时间 = 0;
            救援总次数 = 0;
            救援成功 = false;
            救援失败 = false;
            曾见阻断 = false;
            曾见播放态 = false;      // 0.11.0：换视频 = 换媒体，上一个视频的「进过播放态」证据一并作废
            // 0.11.1：硬不可播是「这条视频」的结论，换视频必须作废，否则新视频会被旧结论压着不救援。
            // 已提示 的记账不在这里清：它按 videoId 比对，首屏那次重复导航才不会把「只弹一次」废掉。
            硬不可播 = false;
            硬不可播原因 = '';
            阻断日志上次 = 0;
            空载起始时间 = 0;
            用户交互时间 = 0;      // 新视频要重新等一次「用户点了播放」
            // 用户已交互 也清掉：虽然 Chrome 的手势授权是文档级的（清了也仍可自动播放），
            // 但「新视频有没有人点过播放」是另一回事——没有点过就只做 cue 预载，不做 load 自动播放。
            用户已交互 = false;
            视频元素引用 = null;   // 新视频会重建 <video>，这里先作废旧引用，逼状态机重新计时
            // 「本页已自动刷新」是按视频算的：换视频必须放开，否则 SPA 切一次之后整台状态机就永久休眠了。
            // 同一视频的 120 秒记账在 sessionStorage 里，仍然会挡住重复刷新。
            自动刷新已用 = false;
            交互重试已用 = false;  // 新视频重新给一次「用户点了播放就再试」的机会
            try { document.documentElement.removeAttribute('data-ns-giveup'); } catch (e) { }
            同步广告过滤状态();
            倒赞导航重置(); // 新视频需重新预测倒赞
        }

        // （0.11.4：巡检心跳/计数变量已声明在可播性自愈的节流变量区，见 2800 行附近——
        //   放前面是为了缩小顶层 catch 兜底路径的 TDZ 死区窗口。）

        // ===== 初始化 =====
        // 每一步单独 try/catch：任何一步失败都不能带塌后面的步骤。
        // 典型场景是 CSP 白名单禁掉全部 Trusted Types 策略名，导致面板内的 innerHTML 抛错——
        // 旧版把整段初始化包在一个 try 里，于是一处失败就等于脚本「静默失效」，
        // 网络层明明在工作、面板和倒赞却全都不出现，排查成本极高。
        let 已初始化 = false;
        function 初始化() {
            if (已初始化) return;
            已初始化 = true;

            const 失败步骤 = [];
            function 试着执行(名称, fn) {
                try {
                    return fn();
                } catch (e) {
                    失败步骤.push(名称);
                    logError('初始化步骤失败：' + 名称, e);
                    // 同步信标：初始化异常时把「卡在哪一步」直接摆到用户眼前，省掉一次「请打开控制台截图」
                    更新信标('⚠ 初始化异常: ' + 名称, true);
                    return undefined;
                }
            }

            试着执行('加载选项', () => 加载选项());
            试着执行('加载统计', () => 加载统计());
            试着执行('注入样式', () => 应用增强样式());
            试着执行('同步广告过滤状态', () => 同步广告过滤状态());

            const 面板已建 = 试着执行('创建统计面板', () => 创建统计面板() === true);
            if (面板已建 !== true) {
                logWarn('面板暂未创建：body 尚未就绪或受 CSP 限制，将由 MutationObserver / 兜底定时器重建');
            }

            // 面板建好后才注册网络层命中回调：钩子可能早就上报过命中，那时还没地方显示
            试着执行('注册网络拦截回调', () => 设置网络拦截回调(命中数 => 记录拦截('广告过滤', 命中数)));

            // 欢迎提示（面板本身已常驻，这里只是顺带弹一下）
            试着执行('欢迎提示', () => setTimeout(() => 显示通知('广告拦截已启用 🛡️', 'success', 2500), 800));

            // 首次进入视频页时拉取一次倒赞（页面已加载完成的情况）
            试着执行('首次倒赞拉取', () => setTimeout(处理预测倒赞, 1200));

            // 用户意图采集：必须先于巡检装好，否则「用户点了播放」这条最关键的信息拿不到，
            // 救援就只能一直走「无交互 → 只预载」的保守路径。
            试着执行('用户交互监听', () => 安装交互监听());

            // 监听 YouTube 单页应用（SPA）的页面切换
            试着执行('SPA 事件绑定', () => {
                window.addEventListener('yt-navigate-finish', 页面导航重置);
                window.addEventListener('yt-navigate-finish', 绑定播放器广告观察器);
                window.addEventListener('yt-page-data-updated', 绑定播放器广告观察器);
            });

            // DOM 变化监听：页面有新增节点时，防抖后统一清理
            // 加入 ±25ms 随机 jitter，打破固定 debounce 模式
            试着执行('MutationObserver 挂载', () => {
                let 防抖计时器;
                const 观察器 = new MutationObserver(() => {
                    clearTimeout(防抖计时器);
                    防抖计时器 = setTimeout(() => {
                        // 回调内的每一步也各自兜住：一次查询异常不该让后续巡检彻底停摆
                        try { 创建统计面板(); } catch (e) { logWarn('面板兜底重建失败:', e && e.message); } // 兜底：万一初始化时 body 还没准备好，或被框架移除
                        try { 绑定播放器广告观察器(); } catch (e) { }
                        try { 绕过年龄限制(); } catch (e) { }
                        try { 处理视频广告(); } catch (e) { }
                        try { 清理页面广告(); } catch (e) { }
                        try { 处理违规弹窗(); } catch (e) { }
                        try { 可播性自愈(); } catch (e) { } // 被节流的会话：认出特征后重拉流
                        try { 播放器救援巡检(); } catch (e) { } // 空载/被挡：阶梯式救援（软复位→重载→换路径→刷新→放弃）
                        try { 清理错误态(); } catch (e) { } // 解封后清理残留错误态
                        try { 检查静默标记(); } catch (e) { } // 真错误才放开错误屏
                        try { 提升视频画质(); } catch (e) { }
                        try { 扫描统计信息面板(); } catch (e) { } // 统计信息面板出现时汉化 + 网速转换
                        try { 处理预测倒赞(); } catch (e) { } // 视频页操作栏出现时拉取并注入倒赞
                    }, 50 + Math.floor(Math.random() * 50));
                });
                // 只监听节点增删，不监听属性变化 —— 大幅降低回调频率（核心性能优化）
                观察器.observe(document.body, { childList: true, subtree: true });
                logOk('MutationObserver 已挂载');
            });

            // 兜底定时器：每 500ms 巡检一次（防止漏网的新增广告位/弹窗）
            // 0.11.4 重构：巡检体抽成 执行主巡检()，驱动方式升级为「Web Worker 心跳优先，
            // 主线程 setTimeout 链兜底」。为什么必须换驱动：受控/后台标签页下 Chrome 的
            // intensive throttling 会把主线程链式 setTimeout 压到 1 次/分钟甚至更慢——
            // QA Round 2 实测「检测字段实时更新但救援/重拉 0 执行（播放请求=0）」正是这个割裂。
            // Worker 内的定时器不受页面可见性节流，postMessage 也不属于 DOM timer，后台照常触发；
            // 若 Worker 被 CSP 拦截（Blob URL 不在 worker-src 白名单等），回退原 setTimeout 链。
            试着执行('主巡检定时器', () => {
                // 巡检体：Worker 与 setTimeout 链两种驱动共用，内部异常逐项兜住，绝不让一轮巡检带塌全部步骤
                function 执行主巡检() {
                    上次巡检时刻 = Date.now(); // 心跳打点：nsdiag 直接可读
                    主巡检次数++;
                    try {
                        绑定播放器广告观察器();
                        处理视频广告();
                        清理页面广告();
                        处理违规弹窗();
                        可播性自愈(); // 被节流的会话：认出特征后重拉流
                        播放器救援巡检(); // 空载 / 被挡：阶梯式救援（唯一入口，内部自带互斥锁）
                        清理错误态(); // 解封后把 ytp-error / visibility:hidden 的残留抹掉
                        隐藏中断提示(); // 「有中断问题?」snackbar
                        检查静默标记(); // 真错误才允许原生错误屏露出来
                        扫描统计信息面板(); // 统计信息面板出现时汉化 + 网速转换
                        处理预测倒赞(); // 持续确保倒赞数据已注入
                    } catch (e) {
                        logWarn('巡检循环异常（下一轮继续）:', e && e.message);
                    }
                }

                let 主链已启动 = false;
                function 启动主线程链() {
                    if (主链已启动) return;
                    主链已启动 = true;
                    logWarn('回退到主线程 setTimeout 巡检链（后台标签页可能被浏览器节流）');
                    // 加入 ±100ms 随机 jitter，打破固定间隔的可预测模式
                    const 抖动间隔 = (基准, 范围) => 基准 + Math.floor(Math.random() * 范围 * 2) - 范围;
                    (function 启动抖动定时器() {
                        setTimeout(function 主循环() {
                            try { 执行主巡检(); } catch (e) { }
                            setTimeout(主循环, 抖动间隔(500, 100));
                        }, 抖动间隔(500, 100));
                    })();
                }

                let worker已接管 = false;
                try {
                    // Worker 内同样保留 400-600ms 抖动，维持「打破固定间隔」的反指纹设计
                    const worker源码 =
                        'function 节拍(){ postMessage(1); setTimeout(节拍, 400 + Math.random() * 200); }' +
                        'onmessage=function(e){ if(e.data==="start"){ 节拍(); } };';
                    const blob = new Blob([worker源码], { type: 'text/javascript' });
                    const 地址 = URL.createObjectURL(blob);
                    巡检心跳Worker = new Worker(地址);
                    巡检心跳Worker.onmessage = function () {
                        try { 执行主巡检(); } catch (e) { logWarn('Worker 巡检异常:', e && e.message); }
                    };
                    // Worker 异步挂掉（极少数 CSP 形态不在构造期抛错）：立刻回退主线程链，
                    // 保证巡检永不断供——宁可被节流，也不能静默停摆。
                    巡检心跳Worker.onerror = function (事件) {
                        logWarn('巡检心跳 Worker 运行错误，回退主线程链:', 事件 && (事件.message || 'unknown'));
                        try { 启动主线程链(); } catch (e) { }
                    };
                    巡检心跳Worker.postMessage('start');
                    worker已接管 = true;
                    logOk('巡检心跳 Worker 已接管主巡检（后台标签页免节流）');
                } catch (e) {
                    logWarn('巡检心跳 Worker 创建失败（可能被 CSP 拦截）:', e && e.message);
                }
                if (!worker已接管) 启动主线程链();
            });

            // 低频兜底：确保面板始终存在（万一被页面移除则重建）
            // 加入 ±500ms jitter
            试着执行('面板兜底定时器', () => {
                (function 启动面板抖动定时器() {
                    function 面板循环() {
                        try { 创建统计面板(); } catch (e) { }
                        setTimeout(面板循环, 3000 + Math.floor(Math.random() * 1000));
                    }
                    setTimeout(面板循环, 3000 + Math.floor(Math.random() * 500));
                })();
            });

            if (失败步骤.length > 0) {
                logError('初始化完成，但以下步骤失败（其余功能已生效）：' + 失败步骤.join('、'));
                // 收尾时把失败步骤汇总到信标上（单项失败时已被 试着执行 逐个显示过，这里补一个总览）
                更新信标('⚠ 初始化异常: ' + 失败步骤.join('、'), true);
            } else {
                logOk('✅ 初始化完成，开始监控');
                // 只有用户主动带 nsdebug 时才显示就绪态，平时保持隐藏
                if (信标调试开启) 更新信标('🛡️ v0.11.4 就绪', false);
            }
        }

        // ===== 等待 body 就绪（@run-at document-start 时 body 可能还不存在） =====
        // 思路：轮询 100ms，最多等 10 秒；一旦 body 出现立即初始化。
        // 初始化包一层可观测的入口：初始化若在真实浏览器里抛出，信标会直接显示异常文本与来源
        // （同步调用 / 轮询回调），不必再让用户开控制台截图。异步定时器里的异常不会被顶层 catch
        // 接住，这正是「信标停在 ⑦、面板不出现」这类现象最难查的原因。
        function 尝试初始化(来源) {
            try {
                初始化();
            } catch (e) {
                try { 更新信标('⚠ 初始化抛出(' + 来源 + '): ' + ((e && e.message) || e), true); } catch (e2) { }
                try { logError('初始化抛出异常（' + 来源 + '）', e); } catch (e3) { }
            }
        }

        function 等待并启动() {
            // 启动去重：DOMContentLoaded / load / 轮询三路都可能先到，只允许真正初始化一次
            let 已启动 = false;
            const 启动 = (来源) => {
                if (已启动) return;
                已启动 = true;
                尝试初始化(来源);
            };

            if (document.body) {
                logInfo('body 已就绪，立即初始化');
                启动('sync');
                return;
            }

            logInfo('body 尚未就绪，开始等待解析完成...');

            // 关键：YouTube 的 <head> 里挂着体积很大的阻塞脚本，弱网/限速下解析器可能被卡住十几秒，
            // 这段时间 document.body 一直是 null、readyState 一直是 loading。
            // 旧版只轮询 10 秒就放弃，于是「页面最终正常渲染，但脚本早已不再等待」——
            // 表现就是面板/倒赞/清理全都不出现，看着像脚本没生效。
            const 就绪即启动 = () => { if (document.body) 启动('event'); };
            try {
                document.addEventListener('readystatechange', 就绪即启动);
                document.addEventListener('DOMContentLoaded', 就绪即启动);
                window.addEventListener('load', 就绪即启动);
            } catch (e) { }

            const 开始时间 = Date.now();
            const 最长等待 = 120000; // 2 分钟：足够覆盖极慢网络，又不至于无限轮询
            const 轮询 = setInterval(() => {
                if (document.body) {
                    clearInterval(轮询);
                    logOk(`body 就绪（等待了 ${Date.now() - 开始时间}ms），开始初始化`);
                    启动('poll');
                } else if (Date.now() - 开始时间 > 最长等待) {
                    clearInterval(轮询);
                    logError('等待 body 超时（120 秒），脚本可能无法正常工作');
                    try { 更新信标('⚠ body 120s 未就绪 rs=' + document.readyState, true); } catch (e) { }
                }
            }, 100);
        }

        信标里程碑('⑦ 等待启动 body=' + (!!document.body) + ' rs=' + document.readyState);

        等待并启动();

        // ===== 临时诊断通道（URL 带 nsdiag 时启用）：把关键状态写进 document.title =====
        // 为什么用 title：没有 DevTools 的环境（自动化/远程协助）也能一眼读到播放器真实状态，
        // 排查「墙没了但播不动」这类问题时，只有这几个字段能区分「服务端不给流」和「我们改坏了」。
        // 0.11.3（QA 反馈）：整页 reload 时 YouTube 服务端会剥掉 query 参数，导致诊断标题在
        // 「自动刷新」这类关键路径上停更。URL 带 nsdiag 时先落 sessionStorage 标记；
        // interval 每轮先读该标志决定是否写 title（主理人规格），这样 reload 后即使参数被剥
        // 诊断也不中断，QA 才能追到「reload 后仍在节流」的窗口。纯诊断通道，无用户可见影响，
        // 标记随标签页关闭（sessionStorage 特性）自然失效。
        try {
            if (/nsdiag/i.test(location.search || '')) {
                sessionStorage.setItem('nextshield_nsdiag', '1');
            }
        } catch (e) { }

        // 每轮都可安全调用的开关读取：URL 参数始终可开启；否则只认会话标记。
        // sessionStorage 不可用（隐私模式等）时退回只认 URL 参数的旧行为。
        function nsdiag通道开启() {
            try {
                if (/nsdiag/i.test(location.search || '')) return true;
                return sessionStorage.getItem('nextshield_nsdiag') === '1';
            } catch (e) {
                return /nsdiag/i.test(location.search || '');
            }
        }

        if (nsdiag通道开启()) {
            setInterval(function () {
                try {
                    if (!nsdiag通道开启()) return; // 每轮先读标志（规格要求：支持会话内开关语义）
                    const 播放器 = document.querySelector('#movie_player');
                    const 视频 = document.querySelector('video');
                    const 初始 = window.ytInitialPlayerResponse || {};
                    const 初始状态 = 初始.playabilityStatus || {};
                    let 实时 = {};
                    try { 实时 = (播放器 && 播放器.getPlayerResponse && 播放器.getPlayerResponse()) || {}; } catch (e) { }
                    const 实时状态 = 实时.playabilityStatus || {};
                    const 墙 = document.querySelector('ytd-enforcement-message-view-model');
                    let 同引用 = null;
                    try { 同引用 = !!(播放器 && 播放器.getPlayerResponse && 播放器.getPlayerResponse() === 初始); } catch (e) { }
                    let 播放请求 = 0;
                    try {
                        播放请求 = performance.getEntriesByType('resource').filter(function (e) {
                            return e.name.indexOf('/youtubei/v1/player') > -1;
                        }).length;
                    } catch (e) { }
                    document.title = JSON.stringify({
                        版本: '0.11.4',
                        同引用: 同引用,
                        播放请求: 播放请求,
                        初始: 初始状态.status,
                        原因: String(初始状态.reason || '').slice(0, 30),
                        错误屏: JSON.stringify(初始状态.errorScreen || {}).slice(0, 220),
                        格式数: ((初始.streamingData || {}).formats || []).length,
                        自适应数: ((初始.streamingData || {}).adaptiveFormats || []).length,
                        实时: 实时状态.status,
                        实时错误屏: !!实时状态.errorScreen,
                        播放状态: 播放器 && 播放器.getPlayerState ? 播放器.getPlayerState() : null,
                        视频宽高: 视频 ? (视频.videoWidth + 'x' + 视频.videoHeight) : null,
                        元素尺寸: 视频 ? (视频.offsetWidth + 'x' + 视频.offsetHeight) : null,
                        可见性: 视频 ? (getComputedStyle(视频).display + '/' + getComputedStyle(视频).visibility + '/' + getComputedStyle(视频).opacity) : null,
                        画质: (function () { try { return 播放器.getPlaybackQuality && 播放器.getPlaybackQuality(); } catch (e) { return 'err'; } })(),
                        可用画质: (function () { try { return (播放器.getAvailableQualityLevels && 播放器.getAvailableQualityLevels() || []).join(','); } catch (e) { return 'err'; } })(),
                        统计分辨率: (function () { try { return 播放器.getStatsForNerds().resolution; } catch (e) { return 'err'; } })(),
                        当前源: 视频 && 视频.currentSrc ? String(视频.currentSrc).slice(0, 90) : null,
                        播放器类: 播放器 ? String(播放器.className).slice(0, 140) : null,
                        底部控制条: (function () {
                            const c = document.querySelector('#movie_player .ytp-chrome-bottom');
                            if (!c) return 'missing';
                            const r = c.getBoundingClientRect();
                            const st = getComputedStyle(c);
                            return st.display + '/' + st.visibility + '/' + Math.round(r.width) + 'x' + Math.round(r.height);
                        })(),
                        控制按钮数: document.querySelectorAll('#movie_player .ytp-chrome-controls .ytp-button').length,
                        播放器数: document.querySelectorAll('#movie_player').length,
                        主播放器: (function () {
                            const 节点 = document.querySelector('#movie_player');
                            if (!节点) return null;
                            const r = 节点.getBoundingClientRect();
                            return Math.round(r.width) + 'x' + Math.round(r.height) + ' top=' + Math.round(r.top) + ' style=' + String(节点.getAttribute('style') || '').slice(0, 60);
                        })(),
                        控制条详情: (function () {
                            const c = document.querySelector('#movie_player .ytp-chrome-bottom');
                            if (!c) return 'missing';
                            const r = c.getBoundingClientRect();
                            return 'top=' + Math.round(r.top) + ' parent=' + String((c.parentElement && c.parentElement.className) || '').slice(0, 50) +
                                   ' style=' + String(c.getAttribute('style') || '').slice(0, 60);
                        })(),
                        视频内联样式: 视频 ? String(视频.getAttribute('style') || '').slice(0, 80) : null,
                        播放器尺寸: (function () {
                            const 节点 = document.querySelector('#player');
                            if (!节点) return null;
                            const r = 节点.getBoundingClientRect();
                            return Math.round(r.width) + 'x' + Math.round(r.height);
                        })(),
                        时长: 视频 ? Math.round(视频.duration) : null,
                        位置: 视频 ? Math.round(视频.currentTime) : null,
                        墙: 墙 ? 1 : 0,
                        墙类: 墙 ? String(墙.className).slice(0, 60) : '',
                        提示候选: (function () {
                            try {
                                const r = document.evaluate(中断文案XPath, document, null, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null);
                                const 列表 = [];
                                for (let i = 0; i < r.snapshotLength && 列表.length < 3; i++) {
                                    const n = r.snapshotItem(i);
                                    const 目标 = 找提示容器(n);
                                    列表.push(String(n.tagName).toLowerCase() + '#' + (n.id || '') + '.' + String(typeof n.className === 'string' ? n.className : '').slice(0, 30) +
                                        ' => ' + (目标 ? String(目标.tagName).toLowerCase() + '#' + (目标.id || '') : 'none'));
                                }
                                return 列表.join(' | ') || 'none';
                            } catch (e) { return 'err:' + e.message; }
                        })(),
                        命中: 网络剥离计数,
                        载荷: 载荷剥离计数,
                        重拉: 重拉次数,
                        空载救援: 救援总次数, // 保留旧字段名：外部脚本/排查习惯仍然按这个名字读
                        救援阶段: 救援阶段,
                        // 阶段 5 要能区分「真放弃」与「放弃后又被用户/自己救回来」，否则排查时看不出真相
                        救援阶段名: (救援阶段 === 5)
                            ? (救援成功 ? '放弃后自行恢复' : '已放弃')
                            : (['待命', '软复位', '预载重载', '换路径', '自动刷新'][救援阶段] || '?'),
                        救援结果: 救援成功 ? '已恢复' : (救援失败 ? '放弃' : (救援阶段 > 0 ? '救援中' : '待命')),
                        救援次数: 救援总次数,
                        救援成功: 救援成功,
                        救援失败: 救援失败,
                        用户已交互: 用户已交互,
                        空载毫秒: 空载起始时间 ? (Date.now() - 空载起始时间) : 0,
                        自动刷新: 自动刷新已用,
                        videoReadyState: 视频 ? 视频.readyState : null,
                        videoNetworkState: 视频 ? 视频.networkState : null,
                        已解封: document.documentElement.hasAttribute('data-ns-recovered'),
                        已放弃: document.documentElement.hasAttribute('data-ns-giveup'),
                        // 0.11.2 新增排查字段：沉默黑屏三缺口的直接证据
                        未封锁: document.documentElement.hasAttribute('data-ns-unblocked'),
                        静默中: document.documentElement.hasAttribute('data-ns-quiet'),
                        硬不可播: 硬不可播,
                        硬不可播原因: 硬不可播原因,
                        墙文案命中: (function () {
                            try {
                                const w = document.querySelector('ytd-enforcement-message-view-model');
                                if (!w) return null;
                                return 违规弹窗文案.test((w.innerText || w.textContent || '').replace(/\s+/g, ' ').trim());
                            } catch (e) { return 'err'; }
                        })(),
                        翻转存档原因: 原错误存档 ? String(原错误存档.原因).slice(0, 40) : null,
                        // 0.11.2 节流自愈排查字段：QA 可直接断言「起播即掐」形态与重拉效果
                        节流原文: (function () {
                            try {
                                const p = document.querySelector('#movie_player');
                                return (p && p.getStatsForNerds) ? String(p.getStatsForNerds().resolution || '') : null;
                            } catch (e) { return 'err'; }
                        })(),
                        重拉成功: 重拉成功次数,
                        // 0.11.3：「管线空载」形态的直接断言字段（QA 复测 9bZkp7q19f0 / dQw4 用）
                        管线空载判定中: (function () {
                            try {
                                const v = document.querySelector('video');
                                return 管线空载(v) ? 1 : 0;
                            } catch (e) { return 'err'; }
                        })(),
                        // 0.11.4：动作层存活三件套——巡检心跳（距上次主巡检毫秒数，-1=从未跑）
                        // + 两个累计计数。检测字段=1 而计数不动即可断定动作层未执行（QA Round 2 的
                        // 「检测过、动作零执行」从此可直接断言，不再靠间接推断）。
                        巡检心跳: 上次巡检时刻 ? (Date.now() - 上次巡检时刻) : -1,
                        主巡检次数: 主巡检次数,
                        自愈巡检次数: 自愈巡检次数,
                        // 0.11.4（主理人规格补充）：页面可见原值——QA 直接判断当前观测是否受
                        // 救援巡检的 visibility 门管（后台假 cued 不动作是设计行为，不是 Bug）；
                        // 自愈上次动作毫秒 = 距上次重拉动作的时间（-1 = 本视频从未动作过），
                        // 区分「从未动作」与「动作过、在等 12s±jitter 间隔」。
                        页面可见: document.visibilityState,
                        自愈上次动作毫秒: 重拉上次时间 ? (Date.now() - 重拉上次时间) : -1,
                        起播节流判定中: (function () {
                            try {
                                const p = document.querySelector('#movie_player');
                                const v = document.querySelector('video');
                                const s = (p && p.getPlayerState) ? p.getPlayerState() : -1;
                                return (s === 1 || s === 3) && !!v && v.readyState === 0 &&
                                    v.networkState === 2 && !v.currentTime ? 1 : 0;
                            } catch (e) { return 'err'; }
                        })()
                    });
                } catch (e) {
                    document.title = 'diag-error:' + (e && e.message);
                }
            }, 1500);
        }
    } catch (e) {
        // catch 内的任何二次异常都不能盖掉原始异常，所以逐句再包一层
        try {
            if (顶层信标更新) 顶层信标更新('⚠ 顶层异常: ' + ((e && e.message) || e), true);
        } catch (e2) { }
        // 顶层虽然断了，初始化仍要尝试跑一遍：能救回来的功能就救回来，不要整份脚本静默停摆
        try {
            if (顶层启动) 顶层启动();
        } catch (e3) { }
        throw e; // 原样抛出：控制台仍能看到真实堆栈，避免被我们吃掉
    }
})();
