// ==UserScript==
// @name         YouTube 优化大师
// @namespace    https://t.me/CMLiussss
// @version      202612061713
// @author       CMLiussss & wlisboy
// @description  YouTube 体验增强脚本：广告自动跳过、赞助片段跳过、画质与倍速控制、自动剧场、进度记忆、截图、字幕导出、画面旋转、界面净化及 CPU 性能优化
// @license      MIT
// @icon         https://raw.cmliussss.net/favicon.ico
// @downloadURL  https://raw.wlisboy.qzz.io/js/YouTube_Master.js
// @updateURL    https://raw.wlisboy.qzz.io/js/YouTube_Master.js
// @match        https://www.youtube.com/*
// @match        https://m.youtube.com/*
// @grant        none
// @run-at       document-start
// @noframes
// ==/UserScript==

(function () {
  "use strict";
  window.__yt_optimize_master__ = window.__yt_optimize_master__ || {};
  (function () {
    "use strict";
    const 日志标签 = "%c[YT优化大师]";
    const 样式信息 = "color:#339af0;font-weight:bold;";
    const 样式成功 = "color:#ff4d4d;font-weight:bold;";
    const 样式警告 = "color:#ffa94d;font-weight:bold;";
    const 样式错误 = "color:#ff6b6b;font-weight:bold;";
    const 脚本版本号 = "202612061713";
    let 调试模式启用 = false;
    function logInfo() {
      if (!调试模式启用) return;
      console.log(日志标签, 样式信息, ...arguments);
    }
    function logOk() {
      console.log(日志标签, 样式成功, ...arguments);
    }
    function logWarn() {
      console.warn(日志标签, 样式警告, ...arguments);
    }
    function logError() {
      console.error(日志标签, 样式错误, ...arguments);
    }
    logOk("v202612061713 脚本已注入 →", location.href);
    let 创建HTML = (s) => s;
    if (window.trustedTypes && window.trustedTypes.createPolicy)
      for (let 尝试 = 1; 尝试 <= 5; 尝试++) {
        const 名称 = 尝试 === 1 ? "nextshield-adb" : "nextshield-adb-" + Math.random().toString(36).slice(2, 8);
        try {
          const policy = window.trustedTypes.createPolicy(名称, { createHTML: (s) => s });
          创建HTML = (s) => policy.createHTML(s);
          logOk("Trusted Types policy「" + 名称 + "」已创建");
          break;
        } catch (e) {
          logWarn("创建 Trusted Types policy「" + 名称 + "」失败:", e.message);
        }
      }
    logOk("广告拦截核心已初始化（策略：跳过按钮 + 广告静音，无 hooks）");
    const 设置键 = "nextshield_adb_options_v2";
    const 选项 = {
      气泡执行提示: true,
      自动画质模式: "best",
      统计信息汉化: true,
      网速单位转换: true,
      绝对日期显示: true,
      首页网格列数: 0,
      倒赞比例条: true,
      预测倒赞数据: true,
      强显跳过按钮: true,
      秒跳广告: true,
      广告时段静音: true,
      广告横幅移除: true,
      检测弹窗处理: true,
      年龄限制绕过: true,
      自动恢复播放: true,
      跳过赞助片段: true,
      评论自动展开: false,
      评论自动翻译: true,
      评论按最新排序: false,
      防自动配音: true,
      暂停确认消除: true,
      界面主题: "dark",
      长按倍速: true,
      默认倍速: 1,
      自动中文字幕: true,
      双语字幕: false,
      音量滚轮微调: false,
      隐藏付费推广: true,
      新标签页打开: false,
      Shorts转普通视频: false,
      阻止悬停预览: false,
      阻止频道预告片: false,
      隐藏片尾推荐卡: false,
      关闭自动连播: false,
      隐藏直播聊天: false,
      隐藏Shorts栏: false,
      隐藏Shorts入口: false,
      自动剧场模式: false,
      进度记忆: false,
      单曲循环按钮: false,
      截图按钮: false,
      字幕导出按钮: false,
      画面旋转按钮: false,
      关闭登录提示: false,
      切后台画中画: false,
      CPU驯服: false,
      WebRTC阻断: false,
      资源锁释放: false,
      H264优先: false,
      调试模式: false,
    };
    function 加载选项() {
      try {
        const 存档 = JSON.parse(localStorage.getItem(设置键) || "{}");
        if (typeof 存档.气泡执行提示 === "boolean") 选项.气泡执行提示 = 存档.气泡执行提示;
        if (typeof 存档.自动画质模式 === "string") {
          if (["best", "1080p", "off"].includes(存档.自动画质模式)) 选项.自动画质模式 = 存档.自动画质模式;
        } else if (typeof 存档.自动最优画质 === "boolean") 选项.自动画质模式 = 存档.自动最优画质 ? "best" : "off";
        if (typeof 存档.统计信息汉化 === "boolean") 选项.统计信息汉化 = 存档.统计信息汉化;
        if (typeof 存档.网速单位转换 === "boolean") 选项.网速单位转换 = 存档.网速单位转换;
        if (typeof 存档.绝对日期显示 === "boolean") 选项.绝对日期显示 = 存档.绝对日期显示;
        if (typeof 存档.评论自动展开 === "boolean") 选项.评论自动展开 = 存档.评论自动展开;
        if (typeof 存档.评论自动翻译 === "boolean") 选项.评论自动翻译 = 存档.评论自动翻译;
        if (typeof 存档.评论按最新排序 === "boolean") 选项.评论按最新排序 = 存档.评论按最新排序;
        if (typeof 存档.默认倍速 === "number" && [1, 1.25, 1.5, 1.75, 2, 2.5, 3].includes(存档.默认倍速))
          选项.默认倍速 = 存档.默认倍速;
        if (typeof 存档.双语字幕 === "boolean") 选项.双语字幕 = 存档.双语字幕;
        if (typeof 存档.音量滚轮微调 === "boolean") 选项.音量滚轮微调 = 存档.音量滚轮微调;
        if (typeof 存档.首页网格列数 === "number" && [-1, 0, 4, 5, 6, 8, 10].includes(存档.首页网格列数))
          选项.首页网格列数 = 存档.首页网格列数;
        if (typeof 存档.倒赞比例条 === "boolean") 选项.倒赞比例条 = 存档.倒赞比例条;
        if (typeof 存档.预测倒赞数据 === "boolean") 选项.预测倒赞数据 = 存档.预测倒赞数据;
        if (typeof 存档.防自动配音 === "boolean") 选项.防自动配音 = 存档.防自动配音;
        if (typeof 存档.暂停确认消除 === "boolean") 选项.暂停确认消除 = 存档.暂停确认消除;
        if (typeof 存档.界面主题 === "string" && ["dark", "light", "auto"].includes(存档.界面主题))
          选项.界面主题 = 存档.界面主题;
        if (typeof 存档.长按倍速 === "boolean") 选项.长按倍速 = 存档.长按倍速;
        if (typeof 存档.自动中文字幕 === "boolean") 选项.自动中文字幕 = 存档.自动中文字幕;
        if (typeof 存档.隐藏付费推广 === "boolean") 选项.隐藏付费推广 = 存档.隐藏付费推广;
        if (typeof 存档.新标签页打开 === "boolean") 选项.新标签页打开 = 存档.新标签页打开;
        if (typeof 存档.Shorts转普通视频 === "boolean") 选项.Shorts转普通视频 = 存档.Shorts转普通视频;
        if (typeof 存档.阻止悬停预览 === "boolean") 选项.阻止悬停预览 = 存档.阻止悬停预览;
        if (typeof 存档.隐藏片尾推荐卡 === "boolean") 选项.隐藏片尾推荐卡 = 存档.隐藏片尾推荐卡;
        if (typeof 存档.关闭自动连播 === "boolean") 选项.关闭自动连播 = 存档.关闭自动连播;
        if (typeof 存档.阻止频道预告片 === "boolean") 选项.阻止频道预告片 = 存档.阻止频道预告片;
        if (typeof 存档.隐藏直播聊天 === "boolean") 选项.隐藏直播聊天 = 存档.隐藏直播聊天;
        if (typeof 存档.隐藏Shorts栏 === "boolean") 选项.隐藏Shorts栏 = 存档.隐藏Shorts栏;
        if (typeof 存档.隐藏Shorts入口 === "boolean") 选项.隐藏Shorts入口 = 存档.隐藏Shorts入口;
        if (typeof 存档.自动剧场模式 === "boolean") 选项.自动剧场模式 = 存档.自动剧场模式;
        if (typeof 存档.进度记忆 === "boolean") 选项.进度记忆 = 存档.进度记忆;
        if (typeof 存档.单曲循环按钮 === "boolean") 选项.单曲循环按钮 = 存档.单曲循环按钮;
        if (typeof 存档.截图按钮 === "boolean") 选项.截图按钮 = 存档.截图按钮;
        if (typeof 存档.字幕导出按钮 === "boolean") 选项.字幕导出按钮 = 存档.字幕导出按钮;
        if (typeof 存档.画面旋转按钮 === "boolean") 选项.画面旋转按钮 = 存档.画面旋转按钮;
        if (typeof 存档.关闭登录提示 === "boolean") 选项.关闭登录提示 = 存档.关闭登录提示;
        if (typeof 存档.H264优先 === "boolean") 选项.H264优先 = 存档.H264优先;
        if (typeof 存档.切后台画中画 === "boolean") 选项.切后台画中画 = 存档.切后台画中画;
        if (typeof 存档.CPU驯服 === "boolean") 选项.CPU驯服 = 存档.CPU驯服;
        if (typeof 存档.WebRTC阻断 === "boolean") 选项.WebRTC阻断 = 存档.WebRTC阻断;
        if (typeof 存档.资源锁释放 === "boolean") 选项.资源锁释放 = 存档.资源锁释放;
        if (typeof 存档.调试模式 === "boolean") 选项.调试模式 = 存档.调试模式;
        const 广告开关键表 = [
          "强显跳过按钮",
          "秒跳广告",
          "广告时段静音",
          "广告横幅移除",
          "检测弹窗处理",
          "年龄限制绕过",
          "自动恢复播放",
          "跳过赞助片段",
        ];
        if (广告开关键表.some((k) => typeof 存档[k] === "boolean"))
          广告开关键表.forEach((k) => {
            if (typeof 存档[k] === "boolean") 选项[k] = 存档[k];
          });
        else if (typeof 存档.快速处理 === "boolean") logInfo("检测到旧版广告过滤开关「快速处理」，已忽略");
        调试模式启用 = !!选项.调试模式;
        if (!["best", "1080p", "off"].includes(选项.自动画质模式)) 选项.自动画质模式 = "best";
        logInfo("已加载功能开关:", { ...选项 });
      } catch (e) {
        logWarn("功能开关存档损坏，使用默认值:", e);
      }
    }
    function 保存选项() {
      try {
        localStorage.setItem(设置键, JSON.stringify(选项));
      } catch (e) {}
    }
    const 原生setTimeout = window.setTimeout.bind(window);
    const 原生setInterval = window.setInterval.bind(window);
    const 原生clearTimeout = window.clearTimeout.bind(window);
    const 原生clearInterval = window.clearInterval.bind(window);
    const 原生rAF = window.requestAnimationFrame.bind(window);
    const 原生cAF = window.cancelAnimationFrame.bind(window);
    const 驯化记录集 = new Set();
    function 是驯化目标(延迟) {
      return 延迟 >= 250 && 延迟 <= 5e3 && Math.abs(延迟 % 250) < 0.01;
    }
    function 安装CPU驯服() {
      if (!选项.CPU驯服) return;
      if (window.__nsTamerInstalled) return;
      window.__nsTamerInstalled = true;
      function 驯化(回调, 延迟, 是否循环, 参数表) {
        const 记录 = {
          已取消: false,
          本轮已触发: false,
          rafId: 0,
          兜底Id: 0,
        };
        驯化记录集.add(记录);
        function 执行() {
          if (记录.已取消 || 记录.本轮已触发) return;
          记录.本轮已触发 = true;
          if (记录.rafId) {
            原生cAF(记录.rafId);
            记录.rafId = 0;
          }
          if (记录.兜底Id) {
            原生clearTimeout(记录.兜底Id);
            记录.兜底Id = 0;
          }
          try {
            回调(...参数表);
          } catch (e) {}
          if (记录.已取消) return;
          if (是否循环) {
            记录.本轮已触发 = false;
            排队(performance.now());
          } else 驯化记录集.delete(记录);
        }
        function 排队(起点) {
          if (记录.已取消) return;
          if (记录.rafId) {
            原生cAF(记录.rafId);
            记录.rafId = 0;
          }
          if (记录.兜底Id) {
            原生clearTimeout(记录.兜底Id);
            记录.兜底Id = 0;
          }
          function 帧() {
            if (记录.已取消 || 记录.本轮已触发) return;
            if (performance.now() - 起点 >= 延迟) {
              执行();
              return;
            }
            记录.rafId = 原生rAF(帧);
          }
          记录.rafId = 原生rAF(帧);
          记录.兜底Id = 原生setTimeout(
            () => {
              if (!记录.已取消 && !记录.本轮已触发) 执行();
            },
            Math.max(延迟, 1e3)
          );
        }
        排队(performance.now());
        return 记录;
      }
      function 清除驯化(句柄) {
        if (!句柄 || typeof 句柄 !== "object" || !驯化记录集.has(句柄)) return false;
        句柄.已取消 = true;
        if (句柄.rafId) 原生cAF(句柄.rafId);
        if (句柄.兜底Id) 原生clearTimeout(句柄.兜底Id);
        驯化记录集.delete(句柄);
        return true;
      }
      window.setTimeout = function (回调, 延迟, ...其余) {
        延迟 = Number(延迟) || 0;
        if (typeof 回调 !== "function" || 回调.__nsNative || !是驯化目标(延迟))
          return 原生setTimeout(回调, 延迟, ...其余);
        return 驯化(回调, 延迟, false, 其余);
      };
      window.setInterval = function (回调, 延迟, ...其余) {
        延迟 = Number(延迟) || 0;
        if (typeof 回调 !== "function" || 回调.__nsNative || !是驯化目标(延迟))
          return 原生setInterval(回调, 延迟, ...其余);
        return 驯化(回调, 延迟, true, 其余);
      };
      window.clearTimeout = function (句柄) {
        if (清除驯化(句柄)) return;
        return 原生clearTimeout(句柄);
      };
      window.clearInterval = function (句柄) {
        if (清除驯化(句柄)) return;
        return 原生clearInterval(句柄);
      };
      logOk("CPU驯服已安装（250ms~5s 整数倍定时器改走 rAF 链，后台自动降频）");
    }
    function 安装WebRTC阻断() {
      if (!选项.WebRTC阻断) return;
      if (window.__nsWebRTCBlocked) return;
      window.__nsWebRTCBlocked = true;
      const 拒因 = "WebRTC blocked by YouTube Master";
      const 假连接 = {
        close() {},
        addEventListener() {},
        removeEventListener() {},
        createDataChannel() {
          return { close() {} };
        },
        createOffer() {
          return Promise.reject(new Error(拒因));
        },
        createAnswer() {
          return Promise.reject(new Error(拒因));
        },
        setLocalDescription() {
          return Promise.reject(new Error(拒因));
        },
        setRemoteDescription() {
          return Promise.reject(new Error(拒因));
        },
        addIceCandidate() {
          return Promise.reject(new Error(拒因));
        },
        getStats() {
          return Promise.resolve({ forEach() {} });
        },
        signalingState: "closed",
        iceConnectionState: "closed",
        connectionState: "closed",
        iceGatheringState: "complete",
      };
      function 假RTCPeerConnection() {
        logInfo("WebRTC阻断: 已拦截一次连接请求");
        return 假连接;
      }
      假RTCPeerConnection.__isStub = true;
      假RTCPeerConnection.generateCertificate = () => Promise.reject(new Error(拒因));
      try {
        window.RTCPeerConnection = 假RTCPeerConnection;
        if (window.webkitRTCPeerConnection) window.webkitRTCPeerConnection = 假RTCPeerConnection;
        logOk("WebRTC阻断已安装（RTCPeerConnection → 假连接）");
      } catch (e) {
        logWarn("WebRTC阻断安装失败:", e);
      }
    }
    function 安装资源锁释放() {
      if (!选项.资源锁释放) return;
      if (window.__nsLocksReleased) return;
      window.__nsLocksReleased = true;
      try {
        if (navigator.locks && typeof navigator.locks.request === "function") {
          navigator.locks.request = function (名称, 选项参数, 回调) {
            const 处理 = typeof 选项参数 === "function" ? 选项参数 : 回调;
            if (typeof 处理 === "function")
              try {
                处理(
                  {
                    name: String(名称),
                    mode: "shared",
                    released() {},
                  },
                  () => {}
                );
              } catch (e) {}
            return Promise.resolve();
          };
          logOk("资源锁释放: Web Locks 已置空");
        }
        if (navigator.wakeLock && typeof navigator.wakeLock.request === "function") {
          navigator.wakeLock.request = function () {
            return Promise.reject(new Error("Wake Lock blocked by YouTube Master"));
          };
          logOk("资源锁释放: Wake Lock 已禁用");
        }
      } catch (e) {
        logWarn("资源锁释放安装失败:", e);
      }
    }
    function 安装H264优先() {
      if (!选项.H264优先) return;
      if (window.__nsH264Installed) return;
      window.__nsH264Installed = true;
      const 非H264编码 = /webm|vp8|vp9|vp09|vp10|av01|av1/i;
      try {
        const 媒体原型 = window.HTMLMediaElement && window.HTMLMediaElement.prototype;
        if (媒体原型 && typeof 媒体原型.canPlayType === "function") {
          const 原canPlayType = 媒体原型.canPlayType;
          媒体原型.canPlayType = function (类型) {
            if (typeof 类型 === "string" && 非H264编码.test(类型)) return "";
            return 原canPlayType.call(this, 类型);
          };
        }
        const MSE = window.MediaSource;
        if (MSE && typeof MSE.isTypeSupported === "function") {
          const 原isTypeSupported = MSE.isTypeSupported;
          MSE.isTypeSupported = function (类型) {
            if (typeof 类型 === "string" && 非H264编码.test(类型)) return false;
            return 原isTypeSupported.call(MSE, 类型);
          };
        }
        logOk("H.264优先已安装（对播放器隐藏 VP8/VP9/AV1 支持）");
      } catch (e) {
        logWarn("H.264优先安装失败:", e);
      }
    }
    加载选项();
    安装CPU驯服();
    安装WebRTC阻断();
    安装资源锁释放();
    安装H264优先();
    function 视频广告处理启用() {
      return (
        选项.强显跳过按钮 ||
        选项.秒跳广告 ||
        选项.广告时段静音 ||
        选项.广告横幅移除 ||
        选项.检测弹窗处理 ||
        选项.年龄限制绕过 ||
        选项.自动恢复播放 ||
        选项.跳过赞助片段
      );
    }
    function 同步广告过滤状态() {
      if (!视频广告处理启用()) {
        if (播放器观察器) {
          播放器观察器.disconnect();
          播放器观察器 = null;
        }
        已绑定播放器 = null;
        恢复音量();
      }
    }
    let 画质已提升 = false;
    let 画质上次补切时间 = 0;
    let 画质连续失败次数 = 0;
    let 画质用户接管 = false;
    let 画质缓冲累计 = 0;
    let 画质上次检查时间 = 0;
    let 画质已让位 = false;
    let 画质上次让位时间 = 0;
    function 重置画质状态() {
      画质已提升 = false;
      画质上次补切时间 = 0;
      画质连续失败次数 = 0;
      画质用户接管 = false;
      画质缓冲累计 = 0;
      画质上次检查时间 = 0;
      画质已让位 = false;
    }
    function 累计画质缓冲(播放器, 现在) {
      if (画质上次检查时间 && 现在 - 画质上次补切时间 > 2e3) {
        let 状态 = NaN;
        try {
          状态 = 播放器.getPlayerState();
        } catch (e) {}
        if (状态 === 3) 画质缓冲累计 += Math.min(现在 - 画质上次检查时间, 1500);
      }
      画质上次检查时间 = 现在;
    }
    function 画质让位(播放器, 选定画质) {
      画质已让位 = true;
      画质上次让位时间 = Date.now();
      try {
        播放器.setPlaybackQualityRange("auto", "auto");
      } catch (e) {}
      logInfo("画质：网络跟不上", 选定画质, "（累计缓冲", Math.round(画质缓冲累计 / 1e3) + " 秒），已改回油管自适应");
      显示通知(`网络跟不上 ${选定画质}，已改回自动画质`, "info", 3e3);
    }
    const 最近通知记录 = new Map();
    const 播放器广告类名 = ["ad-showing", "ad-interrupting", "ytp-ad-player-overlay", "ytp-ad-display-override"];
    let 播放器观察器 = null;
    let 已绑定播放器 = null;
    let 广告静音已应用 = false;
    let 广告静音前音量 = null;
    let 广告静音前是否静音 = null;
    let 广告静音恢复定时器 = null;
    let 音量恢复保护定时器 = null;
    let 秒跳已处理 = false;
    let 秒跳冷却至 = 0;
    let 秒跳点击次数 = 0;
    let 秒跳上次流时长 = 0;
    let 秒跳待确认时间 = 0;
    let 上轮在广告中 = false;
    let 广告会话开始时间 = 0;
    let 广告会话已起播 = false;
    let 秒跳重载次数 = 0;
    let 正片进度快照 = 0;
    let 检测弹窗冷却至 = 0;
    let 年龄弹窗最近出现 = 0;
    let 年龄卡住计数 = 0;
    let 已配音通知视频ID = null;
    let 长按倍速已安装 = false;
    let 长按倍速原速 = null;
    let 新标签页已安装 = false;
    let 中字幕处理视频ID = null;
    let 画中画监听已安装 = false;
    const 策略键表 = [
      "强显跳过按钮",
      "秒跳广告",
      "广告时段静音",
      "广告横幅移除",
      "检测弹窗处理",
      "年龄限制绕过",
      "自动恢复播放",
      "跳过赞助片段",
    ];
    const 统计 = {};
    策略键表.forEach((k) => {
      统计[k] = 0;
    });
    const 存档键 = "nextshield_adb_stats_v1";
    function 统计总数() {
      return 策略键表.reduce((n, k) => n + (统计[k] || 0), 0);
    }
    function 今日日期字符串() {
      const d = new Date();
      return (
        d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0")
      );
    }
    function 加载统计() {
      try {
        const 存档 = JSON.parse(localStorage.getItem(存档键) || "{}");
        策略键表.forEach((k) => {
          统计[k] = Number.isFinite(存档[k]) ? 存档[k] : 0;
        });
        const 今天 = 今日日期字符串();
        if (存档.今日日期 === 今天 && Number.isFinite(存档.今日计数)) 统计.今日计数 = 存档.今日计数;
        else 统计.今日计数 = 0;
        统计.今日日期 = 今天;
        logInfo("已加载历史统计:", { ...统计 });
      } catch (e) {
        logWarn("统计存档损坏，从 0 重新开始:", e);
      }
    }
    function 保存统计() {
      try {
        localStorage.setItem(存档键, JSON.stringify(统计));
      } catch (e) {}
    }
    const 浅色媒体查询 = window.matchMedia ? window.matchMedia("(prefers-color-scheme: light)") : null;
    function 取生效主题() {
      if (选项.界面主题 === "light") return "light";
      if (选项.界面主题 === "auto") return 浅色媒体查询 && 浅色媒体查询.matches ? "light" : "dark";
      return "dark";
    }
    function 应用界面主题() {
      const 主题 = 取生效主题();
      if (面板节点) 面板节点.dataset.nsTheme = 主题;
      const 通知堆栈 = document.querySelector(".nextshield-notification-stack");
      if (通知堆栈) 通知堆栈.dataset.nsTheme = 主题;
    }
    function 应用增强样式() {
      if (document.querySelector("#nextshield-style")) return;
      const 样式 = document.createElement("style");
      样式.id = "nextshield-style";
      样式.textContent = `
            /* ===== 常驻统计面板（右下角，始终可见） ===== */
            .nextshield-stats {
                position: fixed;
                bottom: 16px;
                right: 16px; /* 默认落点与拖动边距一致：右下角、四边 16px，与「DouYin 优化大师」小组件统一 */
                z-index: 2147483647;
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                color: var(--ns-text);
                user-select: none;
                cursor: grab;
                opacity: 0;
                transform: translateY(20px);
                transition: opacity .4s ease, transform .4s cubic-bezier(.18,.89,.32,1.28), left 0s, top 0s;
                /* 主题变量：深色为默认，[data-ns-theme="light"] 时覆盖为浅色 */
                --ns-bg: rgba(15, 15, 20, .82);
                --ns-bg-strong: rgba(15, 15, 20, .9);
                --ns-border: rgba(255,255,255,.12);
                --ns-hover: rgba(30, 30, 40, .9);
                --ns-text: #fff;
                --ns-success: #ff4d4d; /* YouTube 红 */
                --ns-count-bg: rgba(255,77,77,.2);
                --ns-zero-bg: rgba(255,255,255,.08);
                --ns-zero-text: rgba(255,255,255,.35);
                --ns-btn-bg: rgba(255,255,255,.08);
                --ns-btn-hover: rgba(255,255,255,.18);
                --ns-switch-track: rgba(255,255,255,.18);
            }
            .nextshield-stats[data-ns-theme="light"] {
                --ns-bg: rgba(255, 255, 255, .93);
                --ns-bg-strong: rgba(255, 255, 255, .97);
                --ns-border: rgba(0, 0, 0, .12);
                --ns-hover: rgba(233, 233, 239, .97); /* 悬停色必须近乎不透明：半透明色会让面板背后的页面内容透出来 */
                --ns-text: #1f1f23;
                --ns-success: #e60000;
                --ns-count-bg: rgba(230, 0, 0, .12);
                --ns-zero-bg: rgba(0, 0, 0, .06);
                --ns-zero-text: rgba(0, 0, 0, .4);
                --ns-btn-bg: rgba(0, 0, 0, .05);
                --ns-btn-hover: rgba(0, 0, 0, .1);
                --ns-switch-track: rgba(0, 0, 0, .22);
            }
            /* 浅色下玻璃模糊叠在白底上几乎不可见，补一层柔和投影保证面板可辨识 */
            .nextshield-stats[data-ns-theme="light"] .ns-header,
            .nextshield-stats[data-ns-theme="light"] .ns-body,
            .nextshield-stats[data-ns-theme="light"].ns-dots::before {
                box-shadow: 0 4px 18px rgba(0, 0, 0, .12);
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
                background: var(--ns-bg);
                border: 1px solid var(--ns-border);
                border-radius: 999px;
                box-shadow: none;
                backdrop-filter: blur(10px);
                font-size: 13px;
                font-weight: 600;
                white-space: nowrap;
                transition: background .25s ease, transform .5s ease;
            }
            .ns-header:hover { background: var(--ns-hover); }
            .ns-shield { font-size: 16px; filter: drop-shadow(0 0 4px rgba(255,77,77,.75)); flex-shrink: 0; }
            .ns-total {
                min-width: 18px;
                text-align: center;
                color: var(--ns-success);
                font-variant-numeric: tabular-nums;
                flex-shrink: 0;
            }
            .ns-arrow { display: inline-flex; align-items: center; justify-content: center; width: 18px; height: 18px; opacity: .6; transition: transform .25s ease; flex-shrink: 0; }
            .ns-arrow svg { width: 16px; height: 16px; fill: none; stroke: var(--ns-text); stroke-width: 2.5; stroke-linecap: round; stroke-linejoin: round; }
            .nextshield-stats.ns-expanded .ns-arrow { transform: rotate(90deg); }
            /* 展开时才用 260px 固定宽（内部没有宽度约束源，不固定会被最宽的设置行撑开）；
               收起态不设宽，让头部胶囊按内容自适应（固定宽会把胶囊拉成长条） */
            .nextshield-stats.ns-expanded { width: 260px; }

            /* 拦截计数 +1 时头部脉冲一下 */
            .nextshield-stats.ns-bump .ns-header { animation: nsBump .5s ease; }
            @keyframes nsBump {
                0%   { transform: scale(1); }
                35%  { transform: scale(1.12); background: rgba(255,77,77,.92); }
                100% { transform: scale(1); }
            }

            .ns-body {
                margin-top: 8px;
                padding: 12px 14px;
                background: var(--ns-bg-strong);
                border: 1px solid var(--ns-border);
                border-radius: 14px;
                box-shadow:none;
                backdrop-filter: blur(10px);
                font-size: 12px;
                font-weight: 500;
                min-width: 190px;
                max-height: calc(100vh - 140px); /* 全部分组展开也不超出视口，超出部分内部滚动 */
                overflow-y: auto;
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
            .ns-row b { font-weight: 700; font-variant-numeric: tabular-nums; color: var(--ns-text); }
            .ns-row-status b { color: var(--ns-success); font-size: 11px; }

            /* 分组折叠：默认收起，点击组标题展开（状态持久化） */
            .ns-group-head {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                margin-top: 6px;
                padding: 6px 0;
                cursor: pointer;
                user-select: none;
                font-weight: 700;
                opacity: .95;
            }
            .ns-group-head:hover { opacity: 1; }
            .ns-group-arrow { display: inline-flex; transition: transform .2s ease; }
            .ns-group-arrow svg { width: 14px; height: 14px; fill: none; stroke: var(--ns-text); stroke-width: 2.5; stroke-linecap: round; stroke-linejoin: round; }
            .ns-group.ns-open .ns-group-arrow { transform: rotate(90deg); }
            .ns-group-body { display: none; }
            .ns-group.ns-open .ns-group-body { display: block; }
            .ns-body::-webkit-scrollbar { width: 6px; }
            .ns-body::-webkit-scrollbar-thumb { background: rgba(128,128,128,.4); border-radius: 3px; }

            /* 分类标签（与「DouYin 优化大师」一致：一行放不下横向滚动） */
            .ns-chips {
                display: flex;
                flex-wrap: nowrap;
                gap: 4px;
                margin-top: 8px;
                padding: 5px 0 9px;
                border-bottom: 1px solid rgba(255,255,255,.1);
                overflow-x: auto;
                overflow-y: hidden;
                scrollbar-width: none;
            }
            .ns-chips::-webkit-scrollbar { display: none; }
            .ns-chip {
                display: inline-flex;
                align-items: center;
                flex-shrink: 0;
                gap: 4px;
                height: 24px;
                padding: 0 7px;
                border: 1px solid var(--ns-border);
                border-radius: 999px;
                background: var(--ns-btn-bg);
                color: var(--ns-text);
                font-family: inherit;
                font-size: 11px;
                font-weight: 600;
                line-height: 1;
                white-space: nowrap;
                cursor: pointer;
                opacity: .75;
                transition: background .2s ease, color .2s ease, border-color .2s ease;
            }
            .ns-chip:hover { border-color: var(--ns-border); background: var(--ns-btn-hover); opacity: 1; }
            .ns-chip.is-active { border-color: var(--ns-success); background: var(--ns-success); color: #fff; opacity: 1; }
            .ns-tab { display: none; }
            .ns-tab.is-active { display: block; }

            /* 还有没显示出来的分类时，靠边的一侧渐隐提示可以横滚（由 刷新chips渐隐 切换） */
            .ns-chips.can-scroll-left {
                mask-image: linear-gradient(to right, transparent 0, #000 18px);
                -webkit-mask-image: linear-gradient(to right, transparent 0, #000 18px);
            }
            .ns-chips.can-scroll-right {
                mask-image: linear-gradient(to right, #000 calc(100% - 18px), transparent 100%);
                -webkit-mask-image: linear-gradient(to right, #000 calc(100% - 18px), transparent 100%);
            }
            .ns-chips.can-scroll-left.can-scroll-right {
                mask-image: linear-gradient(to right, transparent 0, #000 18px, #000 calc(100% - 18px), transparent 100%);
                -webkit-mask-image: linear-gradient(to right, transparent 0, #000 18px, #000 calc(100% - 18px), transparent 100%);
            }

            .ns-strategy { padding-top: 2px; }

            /* 策略开关左侧的拦截计数徽标 */
            .ns-toggle-label { display: inline-flex; align-items: center; gap: 6px; }
            .ns-count {
                min-width: 18px;
                padding: 0 5px;
                border-radius: 999px;
                background: var(--ns-count-bg);
                color: var(--ns-success);
                font-size: 10px;
                font-weight: 700;
                font-variant-numeric: tabular-nums;
                text-align: center;
                line-height: 16px;
                flex-shrink: 0;
            }
            /* 计数为 0 时淡化，避免一堆 0 抢眼 */
            .ns-count[data-zero] { background: var(--ns-zero-bg); color: var(--ns-zero-text); }

            /* 功能开关勾选项 */
            .ns-toggles { padding-top: 2px; }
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
                background: var(--ns-switch-track);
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
            .ns-toggle input:checked + .ns-toggle-switch { background: var(--ns-success); }
            .ns-toggle input:checked + .ns-toggle-switch::after { transform: translateX(14px); }
            .ns-toggle-select select {
                width: fit-content;
                min-width: 0;
                max-width: 100%;
                height: 26px;
                padding: 0 8px;
                border: 1px solid var(--ns-border);
                border-radius: 8px;
                background: var(--ns-btn-bg);
                color: var(--ns-text);
                font-size: 11px;
                outline: none;
                cursor: pointer;
            }
            .ns-toggle-select select option { color: #111; }
            /* 下拉框行的文字不折行（「默认倍速」曾被挤成两行）；放不下时面板整体变宽 */
            .ns-toggle-select > span { white-space: nowrap; }

            .ns-actions {
                display: flex;
                gap: 8px;
                margin-top: 8px;
                padding-top: 8px;
                border-top: 1px solid rgba(255,255,255,.1);
            }
            .ns-actions button {
                flex: 1;
                padding: 5px 4px;
                background: var(--ns-btn-bg);
                border: 1px solid var(--ns-border);
                border-radius: 8px;
                color: var(--ns-text);
                font-size: 11px;
                white-space: nowrap;
                cursor: pointer;
                transition: background .2s ease;
            }
            .ns-actions button:hover { background: var(--ns-btn-hover); }

            /* 最小化为一个小盾牌圆点，点击恢复 */
            .nextshield-stats.ns-dots .ns-header,
            .nextshield-stats.ns-dots .ns-body { display: none; }
            .nextshield-stats.ns-dots::before {
                content: '🛡️';
                font-size: 18px;
                display: block;
                padding: 8px 10px;
                background: var(--ns-bg);
                border: 1px solid var(--ns-border);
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
            /* 浅色页面下彩色胶囊加深投影，避免发灰看不清 */
            .nextshield-notification-stack[data-ns-theme="light"] .nextshield-notification { box-shadow: 0 6px 20px rgba(0,0,0,.18); }

            /* 隐藏「含付费推广」角标（开关通过 html[data-ns-hide-promo] 属性控制，CSS 隐藏不动 DOM） */
            html[data-ns-hide-promo] .ytp-paid-content-overlay { display: none !important; }
            /* 阻止缩略图悬停预览：隐藏 YouTube 悬停时插入 body 的全局预览播放器（CSS 隐藏不动 DOM） */
            html[data-ns-no-hover-preview] ytd-video-preview,
            html[data-ns-no-hover-preview] #video-preview { display: none !important; }
            /* 隐藏片尾推荐卡（播放结束前遮挡画面的下一视频/订阅卡） */
            html[data-ns-hide-endscreen] .ytp-ce-element { display: none !important; }
            /* 版本行：发现新版本后可点击打开安装页 */
            .ns-version[data-update] { cursor: pointer; color: #ffa94d; text-decoration: underline; }
            .nextshield-notification.ad-blocked { background: linear-gradient(135deg, rgba(176, 92, 92, .88) 0%, rgba(150, 74, 74, .88) 100%); }
            .nextshield-notification.success { background: linear-gradient(135deg, rgba(224, 32, 32, .9) 0%, rgba(178, 24, 24, .9) 100%); }
            .nextshield-notification.info { background: linear-gradient(135deg, rgba(56, 142, 180, .88) 0%, rgba(42, 115, 150, .88) 100%); }
            .nextshield-notification.warning { background: linear-gradient(135deg, rgba(177, 136, 67, .88) 0%, rgba(149, 111, 49, .88) 100%); }
            .notification-icon { display: inline-block; margin-right: 6px; font-size: 13px; }
            .notification-progress {
                position: absolute; bottom: 0; left: 0; height: 2px;
                background: rgba(255,255,255,.22); border-radius: 0 0 10px 10px;
                animation: nsProgress 3s linear forwards;
            }
            @keyframes nsProgress { from { width: 100%; } to { width: 0%; } }

            /* 反检测：不对广告 slot 施加 display:none，避免 YouTube 校验失败触发拦截器检测弹窗。 */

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

            /* 播放器工具条按钮（单曲循环 / 截图 / 字幕导出 / 旋转）：按钮直接用油管自己的 ytp-button 类名与结构，
               尺寸、悬停胶囊、按下加深、焦点环、全屏放大、窄窗口收起全部由油管样式接管。这里只补两样：
               开关打开态、非新版布局下的图标内边距 */
            /* 开关型按钮（单曲循环 / 旋转镜像）打开时背景胶囊常亮：配色沿用油管新版「开关已打开」的令牌 */
            .ytp-chrome-controls .ytp-right-controls .ytp-button.ns-player-btn[aria-pressed="true"]::before {
                background-color: var(--yt-sys-color-baseline--overlay-button-primary, rgba(255,255,255,.3)) !important;
            }
            /* 新版布局靠油管的 delhi 规则给图标加内边距撑出 48×40；旧布局没有这条，补一个等价的 */
            #movie_player:not(.ytp-delhi-modern-icons) .ytp-chrome-controls .ytp-button.ns-player-btn svg { width: 24px; height: 24px; padding: 8px 12px; }

            /* 隐藏 Shorts 栏 / 入口（CSS 隐藏不动 DOM） */
            html[data-ns-hide-shorts-shelf] ytd-rich-section-renderer:has(ytd-rich-shelf-renderer[is-shorts]),
            html[data-ns-hide-shorts-shelf] ytd-rich-section-renderer:has(ytm-shorts-lockup-view-model),
            html[data-ns-hide-shorts-shelf] ytd-reel-shelf-renderer { display: none !important; }
            html[data-ns-hide-shorts-entry] ytd-mini-guide-entry-renderer:has(a[href^="/shorts"]),
            html[data-ns-hide-shorts-entry] ytd-guide-entry-renderer:has(a[href^="/shorts"]),
            html[data-ns-hide-shorts-entry] ytd-masthead a[href^="/shorts"] { display: none !important; }

            /* 画面旋转 / 镜像：变量由脚本写在播放器上，只有带 ns-rotated 类时才生效，平时不碰油管自己的样式 */
            #movie_player.ns-rotated video.html5-main-video {
                transform: var(--ns-rot, rotate(0deg)) scale(var(--ns-rot-scale, 1)) var(--ns-rot-mirror, scaleX(1)) !important;
            }
            /* 字幕导出菜单：直接套用油管设置菜单的类名与结构（ytp-popup ytp-settings-menu / ytp-menuitem），
               毛玻璃底、圆角、行高、图标与文字的内边距、全屏下的位置都来自油管样式，宽高由脚本按内容量出后
               写在菜单上（同油管自己的做法）。这里只补：指针手型、悬停 / 键盘焦点高亮（配色用油管的次要叠加令牌） */
            .ns-player-menu .ytp-menuitem { cursor: pointer; }
            .ns-player-menu .ytp-menuitem:hover > *, .ns-player-menu .ytp-menuitem:focus > * {
                background-color: var(--yt-sys-color-baseline--overlay-button-secondary, rgba(255,255,255,.1));
            }
        `;
      (document.head || document.documentElement).appendChild(样式);
      logOk("样式已注入");
    }
    let 面板节点 = null;
    const 实例标记 = "ns-" + Math.random().toString(36).slice(2, 10);
    let 会话拖动锚 = null;
    function 加载面板位置() {
      return 会话拖动锚;
    }
    function 保存面板位置(left, top) {
      会话拖动锚 = {
        left,
        top,
      };
    }
    const 面板边距 = 16;
    function 限制面板位置(节点, left, top) {
      const 宽 = 节点.offsetWidth || 220;
      const 高 = 节点.offsetHeight || 40;
      const 最大左 = Math.max(面板边距, window.innerWidth - 宽 - 面板边距);
      const 最大上 = Math.max(面板边距, window.innerHeight - 高 - 面板边距);
      return {
        left: Math.min(Math.max(left, 面板边距), 最大左),
        top: Math.min(Math.max(top, 面板边距), 最大上),
      };
    }
    function 把面板收回可视范围(节点) {
      if (!节点 || !节点.style.left) return;
      const 安全位置 = 限制面板位置(节点, parseFloat(节点.style.left) || 0, parseFloat(节点.style.top) || 0);
      节点.style.left = 安全位置.left + "px";
      节点.style.top = 安全位置.top + "px";
    }
    function 绑定面板拖动(节点) {
      let 拖动中 = false;
      let 起始X = 0,
        起始Y = 0,
        起始Left = 0,
        起始Top = 0;
      function 取指针坐标(e) {
        const 触点 = e.touches && e.touches[0];
        return {
          x: 触点 ? 触点.clientX : e.clientX,
          y: 触点 ? 触点.clientY : e.clientY,
        };
      }
      function 是否可交互元素(目标) {
        return !!(
          目标.closest && 目标.closest("button, input, select, label.ns-toggle, .ns-actions, .ns-quality-mode")
        );
      }
      function 开始拖动(e) {
        if (是否可交互元素(e.target)) return;
        拖动中 = true;
        delete 节点.dataset.拖动已移动;
        const 矩形 = 节点.getBoundingClientRect();
        起始Left = 矩形.left;
        起始Top = 矩形.top;
        const p = 取指针坐标(e);
        起始X = p.x;
        起始Y = p.y;
        document.addEventListener("mousemove", 拖动中处理, { passive: false });
        document.addEventListener("mouseup", 结束拖动);
        document.addEventListener("touchmove", 拖动中处理, { passive: false });
        document.addEventListener("touchend", 结束拖动);
      }
      function 拖动中处理(e) {
        if (!拖动中) return;
        const p = 取指针坐标(e);
        const dx = p.x - 起始X;
        const dy = p.y - 起始Y;
        if (!节点.dataset.拖动已移动 && (Math.abs(dx) > 3 || Math.abs(dy) > 3)) {
          节点.dataset.拖动已移动 = "1";
          节点.style.left = 起始Left + "px";
          节点.style.top = 起始Top + "px";
          节点.style.right = "auto";
          节点.style.bottom = "auto";
          节点.classList.add("ns-dragging");
        }
        if (!节点.dataset.拖动已移动) return;
        if (e.cancelable) e.preventDefault();
        const 安全位置 = 限制面板位置(节点, 起始Left + dx, 起始Top + dy);
        节点.style.left = 安全位置.left + "px";
        节点.style.top = 安全位置.top + "px";
      }
      function 结束拖动() {
        if (!拖动中) return;
        拖动中 = false;
        document.removeEventListener("mousemove", 拖动中处理);
        document.removeEventListener("mouseup", 结束拖动);
        document.removeEventListener("touchmove", 拖动中处理);
        document.removeEventListener("touchend", 结束拖动);
        if (节点.dataset.拖动已移动) {
          节点.classList.remove("ns-dragging");
          节点.style.right = "auto";
          节点.style.bottom = "auto";
          节点.dataset.位置已固定 = "1";
          保存面板位置(parseFloat(节点.style.left) || 0, parseFloat(节点.style.top) || 0);
          logInfo("面板位置已保存:", 节点.style.left, 节点.style.top);
        }
      }
      节点.addEventListener("mousedown", (e) => {
        if (e.button === 0) 开始拖动(e);
      });
      节点.addEventListener("touchstart", 开始拖动, { passive: true });
      window.addEventListener("resize", () => {
        把面板收回可视范围(节点);
      });
    }
    function 创建统计面板() {
      if (!document.body) {
        logWarn("创建面板失败：document.body 尚未就绪");
        return false;
      }
      if (面板节点 && 面板节点.isConnected) return true;
      const 旧的 = document.querySelector(".nextshield-stats");
      if (旧的 && 旧的.querySelector(".ns-header")) {
        面板节点 = 旧的;
        if (旧的.dataset.nsOwner !== 实例标记) {
          旧的.dataset.nsOwner = 实例标记;
          logWarn("页面上已有统计面板（可能重复安装了本脚本），已直接接管，不再重建");
        }
        刷新面板();
        应用界面主题();
        return true;
      }
      if (旧的) {
        logInfo("发现损坏的残留面板，移除后重建");
        旧的.remove();
      }
      面板节点 = document.createElement("div");
      面板节点.className = "nextshield-stats";
      面板节点.dataset.nsOwner = 实例标记;
      面板节点.innerHTML = 创建HTML(`
            <div class="ns-header">
                <span class="ns-shield">🛡️</span>
                <span>已拦截</span>
                <span class="ns-total">0</span>
                <span class="ns-arrow"><svg viewBox="0 0 24 24"><polyline points="9 6 15 12 9 18"/></svg></span>
            </div>
            <div class="ns-body">
            <div class="ns-row ns-row-status"><span>📡 广告过滤策略</span><b class="ns-ad-count">未过滤</b></div>
                <div class="ns-row ns-row-status"><span>📅 今日拦截</span><b class="ns-today-count">0</b></div>
                <div class="ns-row ns-row-status"><span>🔄 版本</span><b class="ns-version" title="发现新版本后点击打开安装页">202612061713</b></div>
                    <div class="ns-chips">
                    <button type="button" class="ns-chip is-active" data-tab="广告拦截"><span>🛡️</span>广告拦截</button>
                    <button type="button" class="ns-chip" data-tab="播放控制"><span>▶️</span>播放控制</button>
                    <button type="button" class="ns-chip" data-tab="字幕音频"><span>🗣️</span>字幕与音频</button>
                    <button type="button" class="ns-chip" data-tab="界面净化"><span>🚫</span>界面净化</button>
                    <button type="button" class="ns-chip" data-tab="性能与优化"><span>⚡</span>性能与优化</button>
                    <button type="button" class="ns-chip" data-tab="评论区互动"><span>💬</span>评论区互动</button>
                    <button type="button" class="ns-chip" data-tab="数据与显示"><span>📊</span>数据与显示</button>
                    </div>
                <div class="ns-panes">
<div class="ns-tab is-active" data-tab="广告拦截"><div class="ns-strategy">
                            <label class="ns-toggle">
                                <span class="ns-toggle-label">🖱️ 强显跳过按钮 <b class="ns-count" data-count="强显跳过按钮">0</b></span>
                                <input type="checkbox" class="ns-toggle-ad-force-skip">
                                <span class="ns-toggle-switch"></span>
                            </label>
                            <label class="ns-toggle">
                                <span class="ns-toggle-label">⏭️ 秒跳广告 <b class="ns-count" data-count="秒跳广告">0</b></span>
                                <input type="checkbox" class="ns-toggle-ad-instant-skip">
                                <span class="ns-toggle-switch"></span>
                            </label>
                            <label class="ns-toggle">
                                <span class="ns-toggle-label">🔇 广告时段静音 <b class="ns-count" data-count="广告时段静音">0</b></span>
                                <input type="checkbox" class="ns-toggle-ad-mute">
                                <span class="ns-toggle-switch"></span>
                            </label>
                            <label class="ns-toggle">
                                <span class="ns-toggle-label">🧹 广告横幅移除 <b class="ns-count" data-count="广告横幅移除">0</b></span>
                                <input type="checkbox" class="ns-toggle-ad-banner">
                                <span class="ns-toggle-switch"></span>
                            </label>
                            <label class="ns-toggle">
                                <span class="ns-toggle-label">🛡️ 检测弹窗处理 <b class="ns-count" data-count="检测弹窗处理">0</b></span>
                                <input type="checkbox" class="ns-toggle-ad-detect-dialog">
                                <span class="ns-toggle-switch"></span>
                            </label>
                            <label class="ns-toggle">
                                <span class="ns-toggle-label">🔞 年龄限制绕过 <b class="ns-count" data-count="年龄限制绕过">0</b></span>
                                <input type="checkbox" class="ns-toggle-ad-age">
                                <span class="ns-toggle-switch"></span>
                            </label>
                            <label class="ns-toggle">
                                <span class="ns-toggle-label">▶️ 自动恢复播放 <b class="ns-count" data-count="自动恢复播放">0</b></span>
                                <input type="checkbox" class="ns-toggle-ad-resume">
                                <span class="ns-toggle-switch"></span>
                            </label>
                            <label class="ns-toggle">
                                <span class="ns-toggle-label">📦 跳过赞助片段 <b class="ns-count" data-count="跳过赞助片段">0</b></span>
                                <input type="checkbox" class="ns-toggle-ad-sponsor">
                                <span class="ns-toggle-switch"></span>
                            </label>
                        </div>
                    </div>
                <div class="ns-tab" data-tab="播放控制"><div class="ns-toggles">
                            <label class="ns-toggle">
                                <span>⏸️ 暂停确认消除</span>
                                <input type="checkbox" class="ns-toggle-autopause">
                                <span class="ns-toggle-switch"></span>
                            </label>
                            <label class="ns-toggle">
                                <span>🔉 音量滚轮微调</span>
                                <input type="checkbox" class="ns-toggle-wheel-vol">
                                <span class="ns-toggle-switch"></span>
                            </label>
                            <label class="ns-toggle">
                                <span>⏹️ 自动关闭连播</span>
                                <input type="checkbox" class="ns-toggle-no-autoplay">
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
                            <label class="ns-toggle ns-toggle-select">
                                <span>⏩ 默认倍速</span>
                                <select class="ns-speed-mode">
                                    <option value="1">不干预</option>
                                    <option value="1.25">1.25x</option>
                                    <option value="1.5">1.5x</option>
                                    <option value="1.75">1.75x</option>
                                    <option value="2">2x</option>
                                    <option value="2.5">2.5x（超倍速）</option>
                                    <option value="3">3x（超倍速）</option>
                                </select>
                            </label>
                            <label class="ns-toggle">
                                <span title="按住 Z 键临时 2 倍速，松开恢复">⏩ 长按倍速</span>
                                <input type="checkbox" class="ns-toggle-hold-speed">
                                <span class="ns-toggle-switch"></span>
                            </label>
                            <label class="ns-toggle">
                                <span title="进入视频页自动切到剧场模式（每视频一次，手动退出后不再切回）">🖥️ 自动剧场模式</span>
                                <input type="checkbox" class="ns-toggle-theater">
                                <span class="ns-toggle-switch"></span>
                            </label>
                            <label class="ns-toggle">
                                <span title="未登录时在本地记住播放进度，再次打开自动续播；已登录由油管自带续播接管">⏮️ 未登录进度记忆</span>
                                <input type="checkbox" class="ns-toggle-progress">
                                <span class="ns-toggle-switch"></span>
                            </label>
                            <label class="ns-toggle">
                                <span title="在播放器右下角控制栏加一个单曲循环按钮">🔁 单曲循环按钮</span>
                                <input type="checkbox" class="ns-toggle-loop-btn">
                                <span class="ns-toggle-switch"></span>
                            </label>
                            <label class="ns-toggle">
                                <span title="在播放器右下角控制栏加一个截图按钮（保存原始分辨率 PNG）">📷 视频截图按钮</span>
                                <input type="checkbox" class="ns-toggle-shot-btn">
                                <span class="ns-toggle-switch"></span>
                            </label>
                            <label class="ns-toggle">
                                <span title="在播放器右下角控制栏加一个字幕导出按钮（导出该视频的转写文稿：原文 SRT / 纯文本）">📜 字幕导出按钮</span>
                                <input type="checkbox" class="ns-toggle-sub-export">
                                <span class="ns-toggle-switch"></span>
                            </label>
                            <label class="ns-toggle">
                                <span title="在播放器右下角控制栏加一个旋转画面按钮（每点一次转 90°，右键切换左右镜像）">🔄 画面旋转按钮</span>
                                <input type="checkbox" class="ns-toggle-rotate-btn">
                                <span class="ns-toggle-switch"></span>
                            </label>
                        </div>
                    </div>

                <div class="ns-tab" data-tab="字幕音频"><div class="ns-toggles">
                            <label class="ns-toggle">
                                <span>🗣️ 原始语言音轨</span>
                                <input type="checkbox" class="ns-toggle-original-audio">
                                <span class="ns-toggle-switch"></span>
                            </label>
                            <label class="ns-toggle">
                                <span>📝 自动中文字幕</span>
                                <input type="checkbox" class="ns-toggle-auto-sub">
                                <span class="ns-toggle-switch"></span>
                            </label>
                            <label class="ns-toggle">
                                <span title="原生字幕显示中文翻译，叠加层显示原文；需配合自动中文字幕或手动开 CC">🔤 双语字幕</span>
                                <input type="checkbox" class="ns-toggle-dual-sub">
                                <span class="ns-toggle-switch"></span>
                            </label>
                        </div>
                    </div>

                <div class="ns-tab" data-tab="界面净化"><div class="ns-toggles">
                            <label class="ns-toggle">
                                <span>📺 Shorts转普通视频</span>
                                <input type="checkbox" class="ns-toggle-shorts-redirect">
                                <span class="ns-toggle-switch"></span>
                            </label>
                            <label class="ns-toggle">
                                <span>🎬 隐藏片尾推荐卡</span>
                                <input type="checkbox" class="ns-toggle-hide-endscreen">
                                <span class="ns-toggle-switch"></span>
                            </label>
                            <label class="ns-toggle">
                                <span>🏷️ 隐藏付费推广</span>
                                <input type="checkbox" class="ns-toggle-hide-promo">
                                <span class="ns-toggle-switch"></span>
                            </label>
                            <label class="ns-toggle">
                                <span>🚫 阻止悬停预览</span>
                                <input type="checkbox" class="ns-toggle-no-hover-preview">
                                <span class="ns-toggle-switch"></span>
                            </label>
                            <label class="ns-toggle">
                                <span title="进入频道页时顶部预告片不自动播放；卡片照常显示，自己点播放不受影响">🚫 预告片不自动播放</span>
                                <input type="checkbox" class="ns-toggle-no-trailer">
                                <span class="ns-toggle-switch"></span>
                            </label>
                            <label class="ns-toggle">
                                <span title="直播页自动收起聊天面板；自己点开的不受影响">💬 默认隐藏直播聊天</span>
                                <input type="checkbox" class="ns-toggle-hide-chat">
                                <span class="ns-toggle-switch"></span>
                            </label>
                            <label class="ns-toggle">
                                <span title="隐藏首页 / 订阅 / 搜索页里的 Shorts 货架">🩳 隐藏 Shorts 栏</span>
                                <input type="checkbox" class="ns-toggle-hide-shorts-shelf">
                                <span class="ns-toggle-switch"></span>
                            </label>
                            <label class="ns-toggle">
                                <span title="隐藏左侧导视栏和顶栏里的 Shorts 入口">🩳 隐藏 Shorts 入口</span>
                                <input type="checkbox" class="ns-toggle-hide-shorts-entry">
                                <span class="ns-toggle-switch"></span>
                            </label>
                            <label class="ns-toggle">
                                <span title="未登录看视频时，自动点掉油管不时弹出的登录引导弹窗（只点它自带的关闭按钮）">🔕 关闭登录提示弹窗</span>
                                <input type="checkbox" class="ns-toggle-dismiss-signin">
                                <span class="ns-toggle-switch"></span>
                            </label>
                            <label class="ns-toggle">
                                <span>🔗 新标签页打开</span>
                                <input type="checkbox" class="ns-toggle-new-tab">
                                <span class="ns-toggle-switch"></span>
                            </label>
                        </div>
                    </div>

                <div class="ns-tab" data-tab="性能与优化"><div class="ns-toggles">
                            <label class="ns-toggle">
                                <span>🔒 WebRTC阻断</span>
                                <input type="checkbox" class="ns-toggle-webrtc-block">
                                <span class="ns-toggle-switch"></span>
                            </label>
                            <label class="ns-toggle">
                                <span>🖼️ 切后台画中画</span>
                                <input type="checkbox" class="ns-toggle-pip">
                                <span class="ns-toggle-switch"></span>
                            </label>
                            <label class="ns-toggle">
                                <span>🔋 CPU驯服</span>
                                <input type="checkbox" class="ns-toggle-cpu-tamer">
                                <span class="ns-toggle-switch"></span>
                            </label>
                            <label class="ns-toggle">
                                <span>😴 资源锁释放</span>
                                <input type="checkbox" class="ns-toggle-lock-release">
                                <span class="ns-toggle-switch"></span>
                            </label>
                            <label class="ns-toggle">
                                <span title="让油管改用 H.264 编码播放（几乎所有设备都有硬解），老设备 / 核显弱的机器更流畅省电，同码率画质略降；需刷新页面生效">🎞️ H.264 优先</span>
                                <input type="checkbox" class="ns-toggle-h264">
                                <span class="ns-toggle-switch"></span>
                            </label>
                        </div>
                    </div>

                <div class="ns-tab" data-tab="评论区互动"><div class="ns-toggles">
                            <label class="ns-toggle">
                                <span>💬 回复自动展开</span>
                                <input type="checkbox" class="ns-toggle-cmt-expand">
                                <span class="ns-toggle-switch"></span>
                            </label>
                            <label class="ns-toggle">
                                <span>🌐 评论自动翻译</span>
                                <input type="checkbox" class="ns-toggle-cmt-translate">
                                <span class="ns-toggle-switch"></span>
                            </label>
                            <label class="ns-toggle">
                                <span>📅 按最新排序</span>
                                <input type="checkbox" class="ns-toggle-cmt-sort">
                                <span class="ns-toggle-switch"></span>
                            </label>
                        </div>
                    </div>

                <div class="ns-tab" data-tab="数据与显示"><div class="ns-toggles">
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
                                <span>📅 绝对日期显示</span>
                                <input type="checkbox" class="ns-toggle-abs-date">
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
                            <label class="ns-toggle ns-toggle-select">
                                <span>🔲 首页网格列数</span>
                                <select class="ns-grid-cols">
                                    <option value="-1">自适应</option>
                                    <option value="0">跟随油管</option>
                                    <option value="4">4 列</option>
                                    <option value="5">5 列</option>
                                    <option value="6">6 列</option>
                                    <option value="8">8 列</option>
                                    <option value="10">10 列</option>
                                </select>
                            </label>
                            <label class="ns-toggle ns-toggle-select">
                                <span>🎨 界面主题</span>
                                <select class="ns-theme-mode">
                                    <option value="dark">深色</option>
                                    <option value="light">浅色</option>
                                    <option value="auto">跟随设备</option>
                                </select>
                            </label>
                        </div>
                    </div>


                </div>
                <div class="ns-actions">
                    <button class="ns-reset">恢复默认</button>
                    <button class="ns-import">导入配置</button>
                    <button class="ns-export">导出配置</button>
                    <button class="ns-min">最小化</button>
                </div>
            </div>
        `);
      document.body.appendChild(面板节点);
      绑定面板拖动(面板节点);
      面板节点.querySelector(".ns-header").addEventListener("click", () => {
        if (面板节点.dataset.拖动已移动) {
          delete 面板节点.dataset.拖动已移动;
          return;
        }
        面板节点.classList.remove("ns-dots");
        if (!面板节点.classList.contains("ns-expanded")) {
          const 展开宽 = 260;
          let 展开高 = 0;
          const body = 面板节点.querySelector(".ns-body");
          try {
            body.style.display = "block";
            body.style.visibility = "hidden";
            body.style.position = "absolute";
            面板节点.classList.add("ns-expanded");
            面板节点.style.width = "260px";
            展开高 = body.offsetHeight + 面板节点.querySelector(".ns-header").offsetHeight + 8;
          } finally {
            body.style.display = "";
            body.style.visibility = "";
            body.style.position = "";
            面板节点.classList.remove("ns-expanded");
            面板节点.style.width = "";
          }
          let 锚点右 = window.innerWidth - 面板边距;
          let 锚点下 = window.innerHeight - 面板边距;
          if (面板节点.style.left) {
            const 矩形 = 面板节点.getBoundingClientRect();
            锚点右 = 矩形.right;
            锚点下 = 矩形.bottom;
          }
          let 新Left = Math.max(面板边距, 锚点右 - 展开宽);
          let 新Top = Math.max(面板边距, 锚点下 - 展开高);
          新Top = Math.min(新Top, window.innerHeight - 展开高 - 面板边距);
          新Top = Math.max(新Top, 面板边距);
          面板节点.style.left = 新Left + "px";
          面板节点.style.top = 新Top + "px";
          面板节点.style.width = "260px";
          面板节点.style.right = "auto";
          面板节点.style.bottom = "auto";
          面板节点.classList.add("ns-expanded");
        } else if (面板节点.dataset.位置已固定) {
          const 存档 = 加载面板位置() || {
            left: 面板边距,
            top: 面板边距,
          };
          面板节点.style.left = 存档.left + "px";
          面板节点.style.top = 存档.top + "px";
          面板节点.style.width = "auto";
          面板节点.classList.remove("ns-expanded");
          限制面板位置(面板节点, 存档.left, 存档.top);
          面板节点.style.left = Math.round(parseFloat(面板节点.style.left)) + "px";
          面板节点.style.top = Math.round(parseFloat(面板节点.style.top)) + "px";
        } else {
          面板节点.style.left = "";
          面板节点.style.top = "";
          面板节点.style.width = "";
          面板节点.style.right = "";
          面板节点.style.bottom = "";
          面板节点.classList.remove("ns-expanded");
        }
      });
      面板节点.querySelector(".ns-reset").addEventListener("click", (e) => {
        e.stopPropagation();
        if (!window.confirm("确定恢复默认配置吗？\n\n所有设置、统计、面板位置等都会被清除，页面将刷新。")) return;
        [设置键, 存档键, 进度存档键].forEach((键) => {
          try {
            localStorage.removeItem(键);
          } catch (err) {}
        });
        会话拖动锚 = null;
        logInfo("已恢复默认配置，页面即将刷新");
        setTimeout(() => {
          location.reload();
        }, 500);
      });
      面板节点.querySelector(".ns-min").addEventListener("click", (e) => {
        e.stopPropagation();
        面板节点.classList.remove("ns-expanded");
        面板节点.classList.add("ns-dots");
        if (面板节点.dataset.位置已固定) {
          const 存档 = 加载面板位置() || {
            left: 面板边距,
            top: 面板边距,
          };
          面板节点.style.left = 存档.left + "px";
          面板节点.style.top = 存档.top + "px";
          面板节点.style.width = "auto";
          限制面板位置(面板节点, 存档.left, 存档.top);
        } else {
          面板节点.style.left = "";
          面板节点.style.top = "";
          面板节点.style.width = "";
          面板节点.style.right = "";
          面板节点.style.bottom = "";
        }
      });
      面板节点.querySelector(".ns-export").addEventListener("click", (e) => {
        e.stopPropagation();
        导出设置();
      });
      面板节点.querySelector(".ns-import").addEventListener("click", (e) => {
        e.stopPropagation();
        const 输入 = document.createElement("input");
        输入.type = "file";
        输入.accept = "application/json,.json";
        输入.addEventListener("change", () => {
          if (输入.files && 输入.files[0]) 导入设置(输入.files[0]);
        });
        输入.click();
      });
      const 版本节点 = 面板节点.querySelector(".ns-version");
      if (版本节点) {
        版本节点.textContent = 脚本版本号;
        版本节点.addEventListener("click", () => {
          window.open("https://raw.wlisboy.qzz.io/js/YouTube_Master.js", "_blank");
        });
      }
      面板节点.addEventListener("click", () => {
        if (面板节点.dataset.拖动已移动) {
          delete 面板节点.dataset.拖动已移动;
          return;
        }
        if (面板节点.classList.contains("ns-dots")) {
          面板节点.classList.remove("ns-dots");
          if (面板节点.dataset.位置已固定) {
            const 存档 = 加载面板位置() || {
              left: 面板边距,
              top: 面板边距,
            };
            面板节点.style.left = 存档.left + "px";
            面板节点.style.top = 存档.top + "px";
            限制面板位置(面板节点, 存档.left, 存档.top);
          } else {
            面板节点.style.left = "";
            面板节点.style.top = "";
            面板节点.style.right = "";
            面板节点.style.bottom = "";
          }
        }
      });
      function 刷新广告策略状态() {
        if (!面板节点) return;
        const 状态节点 = 面板节点.querySelector(".ns-ad-count");
        if (!状态节点) return;
        if (
          [
            "强显跳过按钮",
            "秒跳广告",
            "广告时段静音",
            "广告横幅移除",
            "检测弹窗处理",
            "年龄限制绕过",
            "自动恢复播放",
            "跳过赞助片段",
          ].reduce((n, k) => n + (选项[k] ? 1 : 0), 0) === 0
        )
          状态节点.textContent = "关闭";
        else 状态节点.textContent = "运行中";
      }
      [
        {
          cls: ".ns-toggle-ad-force-skip",
          key: "强显跳过按钮",
        },
        {
          cls: ".ns-toggle-ad-instant-skip",
          key: "秒跳广告",
        },
        {
          cls: ".ns-toggle-ad-mute",
          key: "广告时段静音",
        },
        {
          cls: ".ns-toggle-ad-banner",
          key: "广告横幅移除",
        },
        {
          cls: ".ns-toggle-ad-detect-dialog",
          key: "检测弹窗处理",
        },
        {
          cls: ".ns-toggle-ad-age",
          key: "年龄限制绕过",
        },
        {
          cls: ".ns-toggle-ad-resume",
          key: "自动恢复播放",
        },
        {
          cls: ".ns-toggle-ad-sponsor",
          key: "跳过赞助片段",
        },
      ].forEach(({ cls, key }) => {
        const 复选框 = 面板节点.querySelector(cls);
        if (!复选框) return;
        复选框.checked = !!选项[key];
        复选框.addEventListener("change", () => {
          选项[key] = 复选框.checked;
          保存选项();
          同步广告过滤状态();
          刷新广告策略状态();
          logInfo(key + "开关 →", 选项[key] ? "开" : "关");
        });
      });
      const 气泡复选框 = 面板节点.querySelector(".ns-toggle-bubble");
      气泡复选框.checked = 选项.气泡执行提示;
      气泡复选框.addEventListener("change", () => {
        选项.气泡执行提示 = 气泡复选框.checked;
        保存选项();
        logInfo("气泡执行提示开关 →", 选项.气泡执行提示 ? "开" : "关");
      });
      const 画质模式选择框 = 面板节点.querySelector(".ns-quality-mode");
      画质模式选择框.value = 选项.自动画质模式;
      画质模式选择框.addEventListener("change", () => {
        选项.自动画质模式 = 画质模式选择框.value;
        保存选项();
        重置画质状态();
        logInfo("自动切换画质模式 →", 选项.自动画质模式);
        提升视频画质();
      });
      const 绝对日期复选框 = 面板节点.querySelector(".ns-toggle-abs-date");
      绝对日期复选框.checked = 选项.绝对日期显示;
      绝对日期复选框.addEventListener("change", () => {
        选项.绝对日期显示 = 绝对日期复选框.checked;
        保存选项();
        logInfo("绝对日期显示开关 →", 选项.绝对日期显示 ? "开" : "关");
        if (!选项.绝对日期显示) 撤销绝对日期();
        else 处理绝对日期();
      });
      const 倍速选择框 = 面板节点.querySelector(".ns-speed-mode");
      倍速选择框.value = String(选项.默认倍速);
      倍速选择框.addEventListener("change", () => {
        const 值 = parseFloat(倍速选择框.value);
        选项.默认倍速 = [1, 1.25, 1.5, 1.75, 2, 2.5, 3].includes(值) ? 值 : 1;
        保存选项();
        默认倍速已应用视频ID = null;
        logInfo("默认倍速 →", 选项.默认倍速 === 1 ? "不干预" : 选项.默认倍速 + "x");
        应用默认倍速();
      });
      const 网格选择框 = 面板节点.querySelector(".ns-grid-cols");
      网格选择框.value = String(选项.首页网格列数);
      网格选择框.addEventListener("change", () => {
        const 值 = parseInt(网格选择框.value, 10) || 0;
        选项.首页网格列数 = [-1, 0, 4, 5, 6, 8, 10].includes(值) ? 值 : 0;
        保存选项();
        logInfo(
          "首页网格列数 →",
          选项.首页网格列数 === -1 ? "自适应" : 选项.首页网格列数 === 0 ? "跟随油管" : 选项.首页网格列数 + " 列"
        );
        应用网格密度();
      });
      const 汉化复选框 = 面板节点.querySelector(".ns-toggle-stats-i18n");
      汉化复选框.checked = 选项.统计信息汉化;
      汉化复选框.addEventListener("change", () => {
        选项.统计信息汉化 = 汉化复选框.checked;
        保存选项();
        logInfo("统计信息汉化开关 →", 选项.统计信息汉化 ? "开" : "关");
        扫描统计信息面板();
      });
      const 网速复选框 = 面板节点.querySelector(".ns-toggle-speed-conv");
      网速复选框.checked = 选项.网速单位转换;
      网速复选框.addEventListener("change", () => {
        选项.网速单位转换 = 网速复选框.checked;
        保存选项();
        logInfo("网速单位转换开关 →", 选项.网速单位转换 ? "开" : "关");
        扫描统计信息面板();
      });
      const 倒赞复选框 = 面板节点.querySelector(".ns-toggle-dislike");
      倒赞复选框.checked = 选项.预测倒赞数据;
      倒赞复选框.addEventListener("change", () => {
        选项.预测倒赞数据 = 倒赞复选框.checked;
        保存选项();
        logInfo("预测倒赞数据开关 →", 选项.预测倒赞数据 ? "开" : "关");
        if (选项.预测倒赞数据) 处理预测倒赞();
        else 清除倒赞注入();
      });
      const 比例条复选框 = 面板节点.querySelector(".ns-toggle-ratebar");
      比例条复选框.checked = 选项.倒赞比例条;
      比例条复选框.addEventListener("change", () => {
        选项.倒赞比例条 = 比例条复选框.checked;
        保存选项();
        logInfo("倒赞比例条开关 →", 选项.倒赞比例条 ? "开" : "关");
        if (!选项.倒赞比例条) 移除倒赞比例条();
        else if (选项.预测倒赞数据) 处理预测倒赞();
      });
      const 音轨复选框 = 面板节点.querySelector(".ns-toggle-original-audio");
      音轨复选框.checked = 选项.防自动配音;
      音轨复选框.addEventListener("change", () => {
        选项.防自动配音 = 音轨复选框.checked;
        保存选项();
        已配音通知视频ID = null;
        logInfo("防自动配音开关 →", 选项.防自动配音 ? "开" : "关");
      });
      const 暂停确认复选框 = 面板节点.querySelector(".ns-toggle-autopause");
      暂停确认复选框.checked = 选项.暂停确认消除;
      暂停确认复选框.addEventListener("change", () => {
        选项.暂停确认消除 = 暂停确认复选框.checked;
        保存选项();
        logInfo("暂停确认消除开关 →", 选项.暂停确认消除 ? "开" : "关");
      });
      const 倍速复选框 = 面板节点.querySelector(".ns-toggle-hold-speed");
      倍速复选框.checked = 选项.长按倍速;
      倍速复选框.addEventListener("change", () => {
        选项.长按倍速 = 倍速复选框.checked;
        保存选项();
        logInfo("长按倍速开关 →", 选项.长按倍速 ? "开" : "关");
      });
      const 滚轮复选框 = 面板节点.querySelector(".ns-toggle-wheel-vol");
      滚轮复选框.checked = 选项.音量滚轮微调;
      滚轮复选框.addEventListener("change", () => {
        选项.音量滚轮微调 = 滚轮复选框.checked;
        保存选项();
        logInfo("音量滚轮微调开关 →", 选项.音量滚轮微调 ? "开" : "关");
      });
      const 中字幕复选框 = 面板节点.querySelector(".ns-toggle-auto-sub");
      中字幕复选框.checked = 选项.自动中文字幕;
      中字幕复选框.addEventListener("change", () => {
        选项.自动中文字幕 = 中字幕复选框.checked;
        保存选项();
        中字幕处理视频ID = null;
        logInfo("自动中文字幕开关 →", 选项.自动中文字幕 ? "开" : "关");
      });
      const 双语复选框 = 面板节点.querySelector(".ns-toggle-dual-sub");
      双语复选框.checked = 选项.双语字幕;
      双语复选框.addEventListener("change", () => {
        选项.双语字幕 = 双语复选框.checked;
        保存选项();
        清理双语字幕();
        logInfo("双语字幕开关 →", 选项.双语字幕 ? "开" : "关");
        if (选项.双语字幕) 处理双语字幕();
      });
      const 付费推广复选框 = 面板节点.querySelector(".ns-toggle-hide-promo");
      付费推广复选框.checked = 选项.隐藏付费推广;
      付费推广复选框.addEventListener("change", () => {
        选项.隐藏付费推广 = 付费推广复选框.checked;
        保存选项();
        应用付费推广设置();
        logInfo("隐藏付费推广开关 →", 选项.隐藏付费推广 ? "开" : "关");
      });
      const 新标签页复选框 = 面板节点.querySelector(".ns-toggle-new-tab");
      新标签页复选框.checked = 选项.新标签页打开;
      新标签页复选框.addEventListener("change", () => {
        选项.新标签页打开 = 新标签页复选框.checked;
        保存选项();
        logInfo("新标签页打开开关 →", 选项.新标签页打开 ? "开" : "关");
      });
      const Shorts复选框 = 面板节点.querySelector(".ns-toggle-shorts-redirect");
      Shorts复选框.checked = 选项.Shorts转普通视频;
      Shorts复选框.addEventListener("change", () => {
        选项.Shorts转普通视频 = Shorts复选框.checked;
        保存选项();
        logInfo("Shorts转普通视频开关 →", 选项.Shorts转普通视频 ? "开" : "关");
        if (选项.Shorts转普通视频) 处理Shorts跳转();
      });
      const 悬停预览复选框 = 面板节点.querySelector(".ns-toggle-no-hover-preview");
      悬停预览复选框.checked = 选项.阻止悬停预览;
      悬停预览复选框.addEventListener("change", () => {
        选项.阻止悬停预览 = 悬停预览复选框.checked;
        保存选项();
        应用悬停预览设置();
        logInfo("阻止悬停预览开关 →", 选项.阻止悬停预览 ? "开" : "关");
      });
      const 展开复选框 = 面板节点.querySelector(".ns-toggle-cmt-expand");
      展开复选框.checked = 选项.评论自动展开;
      展开复选框.addEventListener("change", () => {
        选项.评论自动展开 = 展开复选框.checked;
        保存选项();
        logInfo("回复自动展开开关 →", 选项.评论自动展开 ? "开" : "关");
      });
      const 翻译复选框 = 面板节点.querySelector(".ns-toggle-cmt-translate");
      翻译复选框.checked = 选项.评论自动翻译;
      翻译复选框.addEventListener("change", () => {
        选项.评论自动翻译 = 翻译复选框.checked;
        保存选项();
        logInfo("评论自动翻译开关 →", 选项.评论自动翻译 ? "开" : "关");
      });
      const 排序复选框 = 面板节点.querySelector(".ns-toggle-cmt-sort");
      排序复选框.checked = 选项.评论按最新排序;
      排序复选框.addEventListener("change", () => {
        选项.评论按最新排序 = 排序复选框.checked;
        保存选项();
        评论排序已设 = false;
        logInfo("按最新排序开关 →", 选项.评论按最新排序 ? "开" : "关");
      });
      const 驯服复选框 = 面板节点.querySelector(".ns-toggle-cpu-tamer");
      驯服复选框.checked = 选项.CPU驯服;
      驯服复选框.addEventListener("change", () => {
        选项.CPU驯服 = 驯服复选框.checked;
        保存选项();
        logInfo("CPU驯服开关 →", 选项.CPU驯服 ? "开" : "关");
        显示通知(
          选项.CPU驯服 ? "CPU驯服将在下次刷新页面后生效 🔄" : "CPU驯服已关闭，刷新页面后恢复原生定时器 🔄",
          "info",
          3500
        );
      });
      const 片尾卡复选框 = 面板节点.querySelector(".ns-toggle-hide-endscreen");
      片尾卡复选框.checked = 选项.隐藏片尾推荐卡;
      片尾卡复选框.addEventListener("change", () => {
        选项.隐藏片尾推荐卡 = 片尾卡复选框.checked;
        保存选项();
        应用片尾推荐卡设置();
        logInfo("隐藏片尾推荐卡开关 →", 选项.隐藏片尾推荐卡 ? "开" : "关");
      });
      const 连播复选框 = 面板节点.querySelector(".ns-toggle-no-autoplay");
      连播复选框.checked = 选项.关闭自动连播;
      连播复选框.addEventListener("change", () => {
        选项.关闭自动连播 = 连播复选框.checked;
        保存选项();
        自动连播状态.视频ID = null;
        if (选项.关闭自动连播) 关闭自动连播();
        logInfo("关闭自动连播开关 →", 选项.关闭自动连播 ? "开" : "关");
      });
      const 剧场复选框 = 面板节点.querySelector(".ns-toggle-theater");
      剧场复选框.checked = 选项.自动剧场模式;
      剧场复选框.addEventListener("change", () => {
        选项.自动剧场模式 = 剧场复选框.checked;
        保存选项();
        剧场状态.视频ID = null;
        logInfo("自动剧场模式开关 →", 选项.自动剧场模式 ? "开" : "关");
      });
      const 进度复选框 = 面板节点.querySelector(".ns-toggle-progress");
      进度复选框.checked = 选项.进度记忆;
      进度复选框.addEventListener("change", () => {
        选项.进度记忆 = 进度复选框.checked;
        保存选项();
        logInfo("未登录进度记忆开关 →", 选项.进度记忆 ? "开" : "关");
      });
      const 循环按钮复选框 = 面板节点.querySelector(".ns-toggle-loop-btn");
      循环按钮复选框.checked = 选项.单曲循环按钮;
      循环按钮复选框.addEventListener("change", () => {
        选项.单曲循环按钮 = 循环按钮复选框.checked;
        保存选项();
        移除播放器按钮();
        logInfo("单曲循环按钮开关 →", 选项.单曲循环按钮 ? "开" : "关");
      });
      const 截图按钮复选框 = 面板节点.querySelector(".ns-toggle-shot-btn");
      截图按钮复选框.checked = 选项.截图按钮;
      截图按钮复选框.addEventListener("change", () => {
        选项.截图按钮 = 截图按钮复选框.checked;
        保存选项();
        移除播放器按钮();
        logInfo("视频截图按钮开关 →", 选项.截图按钮 ? "开" : "关");
      });
      const 字幕导出复选框 = 面板节点.querySelector(".ns-toggle-sub-export");
      字幕导出复选框.checked = 选项.字幕导出按钮;
      字幕导出复选框.addEventListener("change", () => {
        选项.字幕导出按钮 = 字幕导出复选框.checked;
        保存选项();
        移除播放器按钮();
        logInfo("字幕导出按钮开关 →", 选项.字幕导出按钮 ? "开" : "关");
      });
      const 旋转按钮复选框 = 面板节点.querySelector(".ns-toggle-rotate-btn");
      旋转按钮复选框.checked = 选项.画面旋转按钮;
      旋转按钮复选框.addEventListener("change", () => {
        选项.画面旋转按钮 = 旋转按钮复选框.checked;
        保存选项();
        移除播放器按钮();
        logInfo("画面旋转按钮开关 →", 选项.画面旋转按钮 ? "开" : "关");
      });
      const 预告片复选框 = 面板节点.querySelector(".ns-toggle-no-trailer");
      预告片复选框.checked = 选项.阻止频道预告片;
      预告片复选框.addEventListener("change", () => {
        选项.阻止频道预告片 = 预告片复选框.checked;
        保存选项();
        logInfo("预告片不自动播放开关 →", 选项.阻止频道预告片 ? "开" : "关");
      });
      const 直播聊天复选框 = 面板节点.querySelector(".ns-toggle-hide-chat");
      直播聊天复选框.checked = 选项.隐藏直播聊天;
      直播聊天复选框.addEventListener("change", () => {
        选项.隐藏直播聊天 = 直播聊天复选框.checked;
        保存选项();
        直播聊天状态.视频ID = null;
        logInfo("默认隐藏直播聊天开关 →", 选项.隐藏直播聊天 ? "开" : "关");
      });
      const Shorts栏复选框 = 面板节点.querySelector(".ns-toggle-hide-shorts-shelf");
      Shorts栏复选框.checked = 选项.隐藏Shorts栏;
      Shorts栏复选框.addEventListener("change", () => {
        选项.隐藏Shorts栏 = Shorts栏复选框.checked;
        保存选项();
        应用Shorts隐藏设置();
        logInfo("隐藏 Shorts 栏开关 →", 选项.隐藏Shorts栏 ? "开" : "关");
      });
      const Shorts入口复选框 = 面板节点.querySelector(".ns-toggle-hide-shorts-entry");
      Shorts入口复选框.checked = 选项.隐藏Shorts入口;
      Shorts入口复选框.addEventListener("change", () => {
        选项.隐藏Shorts入口 = Shorts入口复选框.checked;
        保存选项();
        应用Shorts隐藏设置();
        logInfo("隐藏 Shorts 入口开关 →", 选项.隐藏Shorts入口 ? "开" : "关");
      });
      const 登录提示复选框 = 面板节点.querySelector(".ns-toggle-dismiss-signin");
      登录提示复选框.checked = 选项.关闭登录提示;
      登录提示复选框.addEventListener("change", () => {
        选项.关闭登录提示 = 登录提示复选框.checked;
        保存选项();
        logInfo("关闭登录提示弹窗开关 →", 选项.关闭登录提示 ? "开" : "关");
      });
      const WebRTC复选框 = 面板节点.querySelector(".ns-toggle-webrtc-block");
      WebRTC复选框.checked = 选项.WebRTC阻断;
      WebRTC复选框.addEventListener("change", () => {
        选项.WebRTC阻断 = WebRTC复选框.checked;
        保存选项();
        logInfo("WebRTC阻断开关 →", 选项.WebRTC阻断 ? "开" : "关");
        显示通知(
          选项.WebRTC阻断 ? "WebRTC阻断将在下次刷新页面后生效 🔄" : "WebRTC阻断已关闭，刷新页面后恢复 🔄",
          "info",
          3500
        );
      });
      const 锁释放复选框 = 面板节点.querySelector(".ns-toggle-lock-release");
      锁释放复选框.checked = 选项.资源锁释放;
      锁释放复选框.addEventListener("change", () => {
        选项.资源锁释放 = 锁释放复选框.checked;
        保存选项();
        logInfo("资源锁释放开关 →", 选项.资源锁释放 ? "开" : "关");
        显示通知(
          选项.资源锁释放 ? "资源锁释放将在下次刷新页面后生效 🔄" : "资源锁释放已关闭，刷新页面后恢复 🔄",
          "info",
          3500
        );
      });
      const H264复选框 = 面板节点.querySelector(".ns-toggle-h264");
      H264复选框.checked = 选项.H264优先;
      H264复选框.addEventListener("change", () => {
        选项.H264优先 = H264复选框.checked;
        保存选项();
        logInfo("H.264优先开关 →", 选项.H264优先 ? "开" : "关");
        显示通知(
          选项.H264优先 ? "H.264 优先将在下次刷新页面后生效 🔄" : "H.264 优先已关闭，刷新页面后恢复 🔄",
          "info",
          3500
        );
      });
      const 画中画复选框 = 面板节点.querySelector(".ns-toggle-pip");
      画中画复选框.checked = 选项.切后台画中画;
      画中画复选框.addEventListener("change", () => {
        选项.切后台画中画 = 画中画复选框.checked;
        保存选项();
        logInfo("切后台画中画开关 →", 选项.切后台画中画 ? "开" : "关");
      });
      const 主题选择框 = 面板节点.querySelector(".ns-theme-mode");
      主题选择框.value = 选项.界面主题;
      主题选择框.addEventListener("change", () => {
        选项.界面主题 = 主题选择框.value;
        保存选项();
        应用界面主题();
        logInfo("界面主题 →", 选项.界面主题);
      });
      const 调试复选框 = 面板节点.querySelector(".ns-toggle-debug");
      调试复选框.checked = 选项.调试模式;
      调试复选框.addEventListener("change", () => {
        选项.调试模式 = 调试复选框.checked;
        调试模式启用 = 选项.调试模式;
        保存选项();
        logOk("调试模式 →", 选项.调试模式 ? "开" : "关");
        if (选项.调试模式) console.log(日志标签, 样式信息, "调试模式已开启，后续诊断日志会输出");
      });
      面板节点.querySelectorAll(".ns-toggle").forEach((标签) => {
        标签.addEventListener("click", (e) => e.stopPropagation());
      });
      刷新广告策略状态();
      const chips容器 = 面板节点.querySelector(".ns-chips");
      let 滚轮滚动帧 = 0;
      chips容器.addEventListener(
        "wheel",
        (e) => {
          if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
          e.preventDefault();
          const 步长 = Math.max(-160, Math.min(160, e.deltaY));
          const 目标 = chips容器.scrollLeft + 步长;
          cancelAnimationFrame(滚轮滚动帧);
          const 起点 = chips容器.scrollLeft;
          const 距离 = 目标 - 起点;
          if (Math.abs(距离) < 1) return;
          const 起始时间 = performance.now();
          const 时长 = 180;
          const 步进 = (now) => {
            const t = Math.min(1, (now - 起始时间) / 时长);
            chips容器.scrollLeft = 起点 + 距离 * (1 - Math.pow(1 - t, 3));
            if (t < 1) 滚轮滚动帧 = requestAnimationFrame(步进);
          };
          滚轮滚动帧 = requestAnimationFrame(步进);
        },
        { passive: false }
      );
      const 刷新chips渐隐 = () => {
        const canLeft = chips容器.scrollLeft > 1;
        const canRight = chips容器.scrollLeft + chips容器.clientWidth < chips容器.scrollWidth - 1;
        chips容器.classList.toggle("can-scroll-left", canLeft);
        chips容器.classList.toggle("can-scroll-right", canRight);
      };
      chips容器.addEventListener("scroll", 刷新chips渐隐);
      requestAnimationFrame(刷新chips渐隐);
      面板节点.querySelectorAll(".ns-chip").forEach((chip) => {
        chip.addEventListener("click", (e) => {
          e.stopPropagation();
          const tabName = chip.dataset.tab;
          面板节点.querySelectorAll(".ns-chip").forEach((c) => c.classList.toggle("is-active", c === chip));
          面板节点
            .querySelectorAll(".ns-tab")
            .forEach((pane) => pane.classList.toggle("is-active", pane.dataset.tab === tabName));
          cancelAnimationFrame(滚轮滚动帧);
          const 行宽 = chips容器.clientWidth;
          const 目标 = chip.offsetLeft + chip.offsetWidth / 2 - 行宽 / 2;
          chips容器.scrollTo({
            left: Math.max(0, 目标),
            behavior: "smooth",
          });
          刷新chips渐隐();
          把面板收回可视范围(面板节点);
        });
      });
      刷新面板();
      应用界面主题();
      requestAnimationFrame(() => 面板节点.classList.add("ns-ready"));
      logOk("✅ 统计面板已创建并挂到 body");
      return true;
    }
    function 刷新面板() {
      if (!面板节点) return;
      const 总数节点 = 面板节点.querySelector(".ns-total");
      if (总数节点) 总数节点.textContent = 统计总数();
      const 今日节点 = 面板节点.querySelector(".ns-today-count");
      if (今日节点) 今日节点.textContent = 统计.今日计数 || 0;
      策略键表.forEach((key) => {
        const 计数节点 = 面板节点.querySelector(`[data-count="${key}"]`);
        if (!计数节点) return;
        const n = 统计[key] || 0;
        计数节点.textContent = n;
        计数节点.toggleAttribute("data-zero", n === 0);
      });
      把面板收回可视范围(面板节点);
    }
    function 记录拦截(策略key, 数量 = 1) {
      if (统计[策略key] === void 0) return;
      统计[策略key] += 数量;
      const 今天 = 今日日期字符串();
      if (统计.今日日期 !== 今天) {
        统计.今日日期 = 今天;
        统计.今日计数 = 0;
      }
      统计.今日计数 = (统计.今日计数 || 0) + 数量;
      保存统计();
      刷新面板();
      logOk(`🎯 拦截 +${数量}（${策略key}）→ 累计 ${统计总数()}`);
      if (面板节点) {
        面板节点.classList.remove("ns-bump");
        面板节点.offsetWidth;
        面板节点.classList.add("ns-bump");
      }
    }
    function 显示通知(消息, 类型 = "info", 持续时长 = 3e3) {
      if (!选项.气泡执行提示) return;
      const 容器挂载点 = document.body || document.documentElement;
      if (!容器挂载点) return;
      const 冷却键 = 类型 + "|" + 消息;
      const 上次时间 = 最近通知记录.get(冷却键) || 0;
      if (Date.now() - 上次时间 < 1500) return;
      最近通知记录.set(冷却键, Date.now());
      let 通知堆栈 = document.querySelector(".nextshield-notification-stack");
      if (!通知堆栈) {
        通知堆栈 = document.createElement("div");
        通知堆栈.className = "nextshield-notification-stack";
        通知堆栈.dataset.nsTheme = 取生效主题();
        容器挂载点.appendChild(通知堆栈);
      }
      const 通知 = document.createElement("div");
      通知.className = `nextshield-notification ${类型}`;
      const 图标表 = {
        "ad-blocked": "🚫",
        success: "✅",
        info: "ℹ️",
        warning: "⚠️",
      };
      通知.innerHTML = 创建HTML(`
            <span class="notification-icon">${图标表[类型] || 图标表.info}</span>${消息}
            <div class="notification-progress"></div>
        `);
      通知堆栈.appendChild(通知);
      setTimeout(() => 通知.classList.add("show"), 50);
      setTimeout(() => {
        通知.classList.remove("show");
        setTimeout(() => 通知.remove(), 400);
      }, 持续时长);
    }
    function 提升视频画质() {
      if (选项.自动画质模式 === "off") return;
      if (画质已让位) return;
      const 播放器 = document.querySelector("#movie_player");
      if (!播放器 || typeof 播放器.getAvailableQualityLevels !== "function") return;
      if (播放器处于广告状态(播放器)) return;
      const 可用画质 = 播放器.getAvailableQualityLevels();
      if (!可用画质 || 可用画质.length === 0) return;
      const 选定画质 = (
        选项.自动画质模式 === "1080p"
          ? ["hd1080", "hd720", "large", "medium", "small"]
          : ["hd2160", "hd1440", "hd1080", "hd720", "large", "medium", "small"]
      ).find((画质) => 可用画质.includes(画质));
      if (画质已提升) {
        if (!选定画质 || 画质用户接管) return;
        const 现在 = Date.now();
        累计画质缓冲(播放器, 现在);
        if (画质缓冲累计 >= 6e3) {
          画质让位(播放器, 选定画质);
          return;
        }
        if (画质连续失败次数 >= 6 || 现在 - 画质上次补切时间 < 2e3) return;
        let 当前画质 = "";
        try {
          当前画质 = 播放器.getPlaybackQuality();
        } catch (e) {
          return;
        }
        if (当前画质 === 选定画质) {
          画质连续失败次数 = 0;
          return;
        }
        画质连续失败次数++;
        画质上次补切时间 = 现在;
        画质缓冲累计 = 0;
        画质上次检查时间 = 0;
        try {
          播放器.setPlaybackQualityRange(选定画质);
        } catch (e) {
          return;
        }
        logInfo("画质被油管改回", 当前画质, "，已重新切到", 选定画质, "（第 " + 画质连续失败次数 + " 次补切）");
        return;
      }
      if (Date.now() - 画质上次让位时间 < 3e5) {
        画质已让位 = true;
        画质已提升 = true;
        logInfo("画质：刚让过位不久，本视频交给油管自适应");
        return;
      }
      画质已提升 = true;
      画质上次补切时间 = Date.now();
      画质上次检查时间 = 0;
      if (选定画质) {
        播放器.setPlaybackQualityRange(选定画质);
        显示通知(`已切换至 ${选定画质} 画质`, "success");
        logInfo("画质已切换至", 选定画质);
      } else 显示通知("当前无可用的更高画质", "info");
    }
    function 播放器处于广告状态(播放器) {
      return !!播放器 && 播放器广告类名.some((类名) => 播放器.classList.contains(类名));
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
      const 播放器 = document.querySelector("#movie_player") || document.querySelector(".html5-video-player");
      if (!播放器) return false;
      if (已绑定播放器 === 播放器 && 播放器观察器) return true;
      if (播放器观察器) {
        播放器观察器.disconnect();
        播放器观察器 = null;
      }
      已绑定播放器 = 播放器;
      播放器观察器 = new MutationObserver(() => {
        处理视频广告();
      });
      播放器观察器.observe(播放器, {
        attributes: true,
        attributeFilter: ["class"],
      });
      if (播放器处于广告状态(播放器)) 处理视频广告();
      logOk("播放器广告观察器已绑定");
      return true;
    }
    function 处理视频广告() {
      const 播放器 =
        已绑定播放器 || document.querySelector("#movie_player") || document.querySelector(".html5-video-player");
      if (播放器) 绑定播放器广告观察器();
      const 在广告中 = 播放器处于广告状态(播放器);
      if (在广告中 && !上轮在广告中) {
        广告会话开始时间 = Date.now();
        广告会话已起播 = false;
      }
      上轮在广告中 = 在广告中;
      if (!在广告中) {
        确认秒跳();
        if (秒跳已处理) {
          秒跳已处理 = false;
          秒跳点击次数 = 0;
        }
        const 播放器API = 获取播放器API(播放器);
        const 页面视频ID = 提取视频ID();
        if (
          播放器API &&
          typeof 播放器API.getCurrentTime === "function" &&
          typeof 播放器API.getVideoData === "function" &&
          页面视频ID
        )
          try {
            const 数据 = 播放器API.getVideoData();
            if (数据 && 数据.video_id === 页面视频ID) 正片进度快照 = 播放器API.getCurrentTime() || 0;
          } catch (e) {}
      }
      处理广告静音(播放器, 在广告中);
      if (!在广告中) return;
      logInfo(
        "[处理视频广告] 检测到广告状态 | classList=" +
          (播放器
            ? Array.from(播放器.classList)
                .filter(function (c) {
                  return c.includes("ad");
                })
                .join(",")
            : "?") +
          " | 强显跳过=" +
          选项.强显跳过按钮
      );
      if (选项.秒跳广告) 秒跳广告(播放器);
      if (选项.强显跳过按钮) 强显跳过按钮();
    }
    function 强显跳过按钮() {
      const 跳过按钮选择器 =
        ".ytp-skip-ad-button, .ytp-ad-skip-button, .ytp-ad-skip-button-modern, .ytp-ad-skip-button-slot, .ytp-ad-skip-button-container, ytp-skip-ad-button";
      let 已显示 = 0;
      document.querySelectorAll(跳过按钮选择器).forEach((btn) => {
        if (btn.style.display === "none") {
          btn.style.display = "";
          已显示++;
        }
      });
      if (已显示 > 0) {
        logInfo("已移除 " + 已显示 + " 个跳过按钮的隐藏属性");
        显示通知("已显示广告跳过按钮 🖱️", "ad-blocked");
        记录拦截("强显跳过按钮", 已显示);
      }
    }
    const 秒跳按钮选择器 = ".ytp-ad-skip-button-modern, .ytp-ad-skip-button, ytp-skip-ad-button";
    function 秒跳成功(消息) {
      秒跳已处理 = true;
      秒跳冷却至 = Date.now() + 3e3;
      秒跳待确认时间 = 0;
      记录拦截("秒跳广告");
      显示通知(消息, "ad-blocked", 2e3);
    }
    function 记秒跳一笔() {
      秒跳已处理 = true;
      秒跳待确认时间 = 0;
      秒跳冷却至 = 0;
      记录拦截("秒跳广告");
      显示通知("已自动跳过广告 ⏭️", "ad-blocked", 2e3);
    }
    function 确认秒跳() {
      if (!秒跳待确认时间) return;
      const 发出时刻 = 秒跳待确认时间;
      秒跳待确认时间 = 0;
      if (Date.now() - 发出时刻 > 2500) return;
      记秒跳一笔();
    }
    function 跳过按钮可点(按钮) {
      const 矩形 = 按钮.getBoundingClientRect();
      if (矩形.width < 4 || 矩形.height < 4) return false;
      for (let 节点 = 按钮.parentElement; 节点 && 节点 !== document.body; 节点 = 节点.parentElement)
        if (节点.getBoundingClientRect().height < 4) return false;
      return 按钮.getAttribute("aria-disabled") !== "true" && !按钮.disabled;
    }
    function 元素装的是广告流(播放器API, 视频) {
      if (!播放器API || !视频) return false;
      let API时长 = NaN,
        API进度 = NaN;
      try {
        API时长 = 播放器API.getDuration();
        API进度 = 播放器API.getCurrentTime();
      } catch (e) {
        return false;
      }
      if (
        Number.isFinite(API时长) &&
        API时长 > 0 &&
        Number.isFinite(视频.duration) &&
        视频.duration > 0 &&
        Math.abs(视频.duration - API时长) > 2
      )
        return true;
      return (
        Number.isFinite(API进度) && Number.isFinite(视频.currentTime) && Math.abs(视频.currentTime - API进度) > 1.5
      );
    }
    function 秒跳广告(播放器) {
      const 广告视频 = 播放器.querySelector("video.html5-main-video") || 播放器.querySelector("video");
      const 流时长 = 广告视频 && Number.isFinite(广告视频.duration) && 广告视频.duration > 0 ? 广告视频.duration : 0;
      if (流时长 > 0) {
        if (秒跳上次流时长 > 0 && Math.abs(流时长 - 秒跳上次流时长) > 1) {
          确认秒跳();
          秒跳点击次数 = 0;
          秒跳冷却至 = 0;
        }
        秒跳上次流时长 = 流时长;
      }
      if (Date.now() < 秒跳冷却至) return;
      const 跳过按钮 = document.querySelector(秒跳按钮选择器);
      if (跳过按钮 && 秒跳点击次数 < 2 && 跳过按钮可点(跳过按钮)) {
        跳过按钮.click();
        秒跳点击次数++;
        秒跳冷却至 = Date.now() + 1e3;
        秒跳待确认时间 = Date.now();
        logInfo("秒跳广告：已点击跳过按钮（第 " + 秒跳点击次数 + " 次）");
        return;
      }
      const 播放器API = 获取播放器API(播放器);
      if (!播放器API) return;
      if (
        广告视频 &&
        广告视频.src &&
        !广告视频.paused &&
        广告视频.readyState >= 2 &&
        流时长 > 0 &&
        流时长 < 600 &&
        广告视频.currentTime < 流时长 - 0.5 &&
        元素装的是广告流(播放器API, 广告视频)
      ) {
        try {
          广告视频.currentTime = 流时长 - 0.2;
        } catch (e) {
          return;
        }
        广告会话已起播 = true;
        秒跳待确认时间 = Date.now();
        秒跳冷却至 = Date.now() + 3e3;
        return;
      }
      if (秒跳重载次数 >= 2 || 广告会话已起播 || Date.now() - 广告会话开始时间 < 1e4) return;
      if (typeof 播放器API.getPlayerState === "function" && 播放器API.getPlayerState() === 1) return;
      const 视频数据 = typeof 播放器API.getVideoData === "function" ? 播放器API.getVideoData() : null;
      if (!视频数据 || !视频数据.video_id) return;
      if (视频数据.video_id !== 提取视频ID()) return;
      if (
        typeof 播放器API.loadVideoWithPlayerVars !== "function" &&
        typeof 播放器API.loadVideoByPlayerVars !== "function"
      )
        return;
      const 重载参数 = {
        videoId: 视频数据.video_id,
        start: Math.max(0, Math.floor(正片进度快照)),
      };
      const 字幕原本开着 = typeof 播放器API.isSubtitlesOn === "function" && 播放器API.isSubtitlesOn();
      try {
        if (typeof 播放器API.loadVideoWithPlayerVars === "function") 播放器API.loadVideoWithPlayerVars(重载参数);
        else 播放器API.loadVideoByPlayerVars(重载参数);
      } catch (e) {
        logWarn("秒跳广告：重载正片失败:", e);
        return;
      }
      秒跳重载次数++;
      if (字幕原本开着 && typeof 播放器API.toggleSubtitlesOn === "function")
        原生setTimeout(() => {
          try {
            if (!播放器API.isSubtitlesOn()) 播放器API.toggleSubtitlesOn();
          } catch (e) {}
        }, 1e3);
      秒跳成功("已重载正片跳过广告 🛡️");
    }
    function 处理广告静音(播放器, 在广告中) {
      if (!选项.广告时段静音) return;
      if (在广告中) {
        const 视频 =
          (播放器 && 播放器.querySelector("video")) ||
          document.querySelector("#movie_player video") ||
          document.querySelector(".html5-video-player video");
        if (!视频) return;
        if (!广告静音已应用) {
          const 播放器API = 获取播放器API(播放器);
          if (播放器API) {
            广告静音前音量 = typeof 播放器API.getVolume === "function" ? 播放器API.getVolume() / 100 : 视频.volume;
            广告静音前是否静音 = typeof 播放器API.isMuted === "function" ? 播放器API.isMuted() : 视频.muted;
          } else {
            广告静音前音量 = 视频.volume;
            广告静音前是否静音 = 视频.muted;
          }
          广告静音已应用 = true;
          记录拦截("广告时段静音");
          显示通知("已静音广告视频 🔇", "ad-blocked");
          logInfo("广告时段静音：已静音广告视频（前音量=", 广告静音前音量, "静音=", 广告静音前是否静音, "）");
        }
        if (广告静音恢复定时器) {
          clearTimeout(广告静音恢复定时器);
          广告静音恢复定时器 = null;
          logInfo("广告时段静音：检测到广告仍在播放，取消挂起的恢复");
        }
        if (!视频.muted) {
          视频.muted = true;
          logInfo("广告时段静音：YouTube 试图取消静音，已重新静音");
        }
      } else if (广告静音已应用 && !广告静音恢复定时器) {
        广告静音恢复定时器 = setTimeout(() => {
          广告静音恢复定时器 = null;
          if (
            播放器处于广告状态(
              已绑定播放器 || document.querySelector("#movie_player") || document.querySelector(".html5-video-player")
            )
          ) {
            logInfo("广告时段静音：延迟确认时发现仍在广告中，跳过恢复");
            return;
          }
          恢复音量();
        }, 1e3);
        logInfo("广告时段静音：检测到广告可能结束，1 秒后确认恢复音量");
      }
    }
    function 恢复音量() {
      if (广告静音恢复定时器) {
        clearTimeout(广告静音恢复定时器);
        广告静音恢复定时器 = null;
      }
      if (音量恢复保护定时器) {
        原生clearInterval(音量恢复保护定时器);
        音量恢复保护定时器 = null;
      }
      if (!广告静音已应用) return;
      const 目标音量 = 广告静音前音量;
      const 目标静音 = 广告静音前是否静音;
      const 视频 = document.querySelector("#movie_player video") || document.querySelector(".html5-video-player video");
      const 播放器API = 获取播放器API();
      if (播放器API) {
        if (目标音量 !== null && typeof 播放器API.setVolume === "function")
          播放器API.setVolume(Math.round(目标音量 * 100));
        if (目标静音 === false && typeof 播放器API.unMute === "function") 播放器API.unMute();
        else if (目标静音 === true && typeof 播放器API.mute === "function") 播放器API.mute();
        logInfo("广告时段静音：已通过播放器 API 恢复音量");
      } else if (视频) {
        if (目标音量 !== null) 视频.volume = 目标音量;
        if (目标静音 !== null) 视频.muted = 目标静音;
        logInfo("广告时段静音：已恢复音量（降级模式）");
      }
      显示通知("已恢复音量 🔊", "success");
      启动音量恢复保护(目标音量, 目标静音);
      广告静音已应用 = false;
      广告静音前音量 = null;
      广告静音前是否静音 = null;
    }
    function 获取播放器API(播放器) {
      const p = 播放器 || document.querySelector("#movie_player") || document.querySelector(".html5-video-player");
      if (p && typeof p.getVolume === "function") return p;
      return null;
    }
    function 启动音量恢复保护(目标音量, 目标静音) {
      if (音量恢复保护定时器) 原生clearInterval(音量恢复保护定时器);
      let 保护次数 = 0;
      const 最大保护次数 = 10;
      音量恢复保护定时器 = 原生setInterval(() => {
        保护次数++;
        if (保护次数 > 最大保护次数) {
          原生clearInterval(音量恢复保护定时器);
          音量恢复保护定时器 = null;
          logInfo("广告时段静音：音量恢复保护已结束");
          return;
        }
        const 播放器 = document.querySelector("#movie_player") || document.querySelector(".html5-video-player");
        if (播放器处于广告状态(播放器)) {
          原生clearInterval(音量恢复保护定时器);
          音量恢复保护定时器 = null;
          logInfo("广告时段静音：保护期间检测到新广告，停止保护");
          return;
        }
        const 播放器API = 获取播放器API(播放器);
        if (播放器API) {
          if (
            目标音量 !== null &&
            typeof 播放器API.getVolume === "function" &&
            typeof 播放器API.setVolume === "function"
          ) {
            const 当前音量 = 播放器API.getVolume();
            const 期望音量 = Math.round(目标音量 * 100);
            if (当前音量 !== 期望音量) {
              播放器API.setVolume(期望音量);
              logInfo("广告时段静音：保护性恢复音量", 当前音量, "→", 期望音量);
            }
          }
          if (目标静音 === false && typeof 播放器API.isMuted === "function" && typeof 播放器API.unMute === "function") {
            if (播放器API.isMuted()) {
              播放器API.unMute();
              logInfo("广告时段静音：保护性取消静音");
            }
          }
        } else {
          const 视频 =
            document.querySelector("#movie_player video") || document.querySelector(".html5-video-player video");
          if (!视频) return;
          if (目标音量 !== null && Math.abs(视频.volume - 目标音量) > 0.01) {
            视频.volume = 目标音量;
            logInfo("广告时段静音：保护性恢复音量（video 元素）");
          }
          if (目标静音 === false && 视频.muted) {
            视频.muted = false;
            logInfo("广告时段静音：保护性取消静音（video 元素）");
          }
        }
      }, 500);
    }
    const 转换显示ID = "nextshield-speed-mbps-display";
    const 转换显示色 = "#42a5f5";
    const 统计面板汉化字典 = {
      "Video ID / sCPN": "视频 ID / 会话标识",
      "Viewport / Frames": "视窗口 / 丢帧统计",
      "Current / Optimal Res": "当前 / 最佳分辨率",
      "Volume / Normalized": "音量 / 响度标准化",
      Codecs: "视频 / 音频编码格式",
      Color: "色彩特性",
      "Connection Speed": "连接速度",
      "Network Activity": "网络活动",
      "Buffer Health": "缓冲时长",
      "Live Latency": "直播延迟",
      "Live Mode": "直播模式",
      "Mystery Text": "开发调试参数",
      Date: "日期",
      "Audio / Video": "音频 / 视频",
      Protected: "受保护内容",
    };
    function 转换Kbps为MBps(kbps字符串) {
      const kbps = parseInt(kbps字符串.replace(/[^0-9]/g, ""), 10);
      if (isNaN(kbps)) return null;
      return (kbps / 8 / 1024).toFixed(2);
    }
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
        显示元素 = document.createElement("span");
        显示元素.id = 转换显示ID;
        显示元素.style.marginLeft = "8px";
        显示元素.style.color = 转换显示色;
        显示元素.style.fontWeight = "bold";
        显示元素.style.whiteSpace = "nowrap";
        if (数值节点.parentElement && 数值节点.parentElement.parentElement)
          数值节点.parentElement.parentElement.appendChild(显示元素);
      }
      显示元素.textContent = `${mbps值} MB/s`;
    }
    function 汉化统计面板(面板节点) {
      if (!选项.统计信息汉化) return;
      const walker = document.createTreeWalker(面板节点, NodeFilter.SHOW_TEXT, null, false);
      let node;
      while ((node = walker.nextNode())) {
        const 文本 = node.nodeValue.trim();
        for (const [英文, 中文] of Object.entries(统计面板汉化字典))
          if (文本 === 英文 || 文本.startsWith(英文 + " ")) {
            node.nodeValue = node.nodeValue.replace(英文, 中文);
            break;
          }
      }
    }
    const 已处理面板 = new WeakSet();
    function 处理统计面板(面板节点) {
      汉化统计面板(面板节点);
      const 标签节点 = document.evaluate(
        ".//div[contains(text(), 'Connection Speed') or contains(text(), '连接速度')]",
        面板节点,
        null,
        XPathResult.FIRST_ORDERED_NODE_TYPE,
        null
      ).singleNodeValue;
      if (标签节点 && 标签节点.nextElementSibling) {
        const 数值节点 =
          标签节点.nextElementSibling.querySelector("span:nth-child(2)") ||
          标签节点.nextElementSibling.querySelector("span");
        if (数值节点) {
          更新网速显示(数值节点);
          if (!已处理面板.has(面板节点)) {
            已处理面板.add(面板节点);
            new MutationObserver(() => 更新网速显示(数值节点)).observe(数值节点, {
              characterData: true,
              childList: true,
              subtree: true,
            });
          }
        }
      }
    }
    function 扫描统计信息面板() {
      document.querySelectorAll(".html5-video-info-panel").forEach(处理统计面板);
    }
    const RYD_API基础 = "https://returnyoutubedislikeapi.com";
    const 倒赞文本标记 = "data-ns-dislike-text";
    const 比例条标记 = "data-ns-ratebar";
    const 倒赞缓存 = new Map();
    let 倒赞当前视频ID = null;
    let 倒赞拉取中ID = null;
    let 倒赞拉取定时器 = null;
    let 倒赞注入观察器 = null;
    function 格式化数字(数值) {
      return new Intl.NumberFormat(navigator.language || "en").format(数值);
    }
    function 提取视频ID() {
      try {
        const url = new URL(location.href);
        if (url.searchParams.get("v")) return url.searchParams.get("v");
        const m = url.pathname.match(/\/(?:embed|shorts|live)\/([\w-]{6,})/);
        if (m) return m[1];
      } catch (e) {}
      return null;
    }
    function 是否Shorts() {
      return location.pathname.startsWith("/shorts");
    }
    const 倒赞选择器表 = {
      操作栏: "#top-level-buttons-computed, #top-level-buttons",
      点赞按钮: [
        "#top-level-buttons-computed like-button-view-model",
        "#segmented-like-button",
        "like-button-view-model",
      ],
      倒赞按钮: [
        "#top-level-buttons-computed dislike-button-view-model",
        "#segmented-dislike-button",
        "dislike-button-view-model",
      ],
      原生按钮: "button",
      文本模板: [
        ".yt-spec-button-shape-next__button-text-content",
        ".ytSpecButtonShapeNextButtonTextContent",
        'button > div[class*="cbox"]',
      ],
      文本模板父: [
        'div > span[role="text"]',
        'button > div.yt-spec-button-shape-next__button-text-content > span[role="text"]',
      ],
      图标按钮类: [
        "yt-spec-button-shape-next--icon-button",
        "ytSpecButtonShapeNextIconButton",
        "ytSpecButtonShapeNextOverrideSmallSizeIcon",
      ],
      图标前置类: ["yt-spec-button-shape-next--icon-leading", "ytSpecButtonShapeNextIconLeading"],
      点赞数节点: ["yt-formatted-string#text", "button"],
    };
    function 多选查询(选择器列表, 父节点) {
      const 根 = 父节点 || document;
      for (const 选择器 of 选择器列表)
        try {
          const 节点 = 根.querySelector(选择器);
          if (节点) return 节点;
        } catch (e) {}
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
    function 获取原生按钮(按钮容器) {
      if (!按钮容器) return null;
      return 按钮容器.querySelector(倒赞选择器表.原生按钮);
    }
    function 获取文本模板(点赞按钮) {
      if (!点赞按钮) return null;
      let 模板 = 多选查询(倒赞选择器表.文本模板, 点赞按钮);
      if (模板) return 模板;
      const 父 = 多选查询(倒赞选择器表.文本模板父, 点赞按钮);
      return 父 ? 父.parentNode : null;
    }
    function 获取倒赞文本节点(倒赞按钮) {
      if (!倒赞按钮) return null;
      const 原生按钮 = 获取原生按钮(倒赞按钮);
      if (!原生按钮) return null;
      return 原生按钮.querySelector("[data-ns-dislike-text]");
    }
    function 读取点赞数() {
      const 点赞按钮 = 获取点赞按钮();
      if (!点赞按钮) return 0;
      const 标签 = (获取原生按钮(点赞按钮) || 点赞按钮).getAttribute("aria-label") || "";
      const 简写 = 解析点赞简写(
        标签
          .replace(/[^\dKkMmBb万亿億.]/g, " ")
          .trim()
          .split(/\s+/)
          .pop() || 标签
      );
      if (简写 > 0) return 简写;
      return 解析点赞简写((获取文本模板(点赞按钮)?.textContent || "").trim());
    }
    function 解析点赞简写(文本) {
      if (!文本) return 0;
      const 匹配 = String(文本).match(/([\d.,]+)\s*([KMB万億亿]?)/i);
      if (!匹配) return parseInt(String(文本).replace(/[^\d]/g, ""), 10) || 0;
      const 基数 = parseFloat(匹配[1].replace(/,/g, ""));
      if (isNaN(基数)) return 0;
      const 后缀 = 匹配[2].toLowerCase();
      if (后缀 === "k") return Math.round(基数 * 1e3);
      if (后缀 === "m") return Math.round(基数 * 1e6);
      if (后缀 === "b") return Math.round(基数 * 1e9);
      if (后缀 === "万") return Math.round(基数 * 1e4);
      if (后缀 === "亿" || 后缀 === "億") return Math.round(基数 * 1e8);
      return Math.round(基数);
    }
    async function 拉取倒赞数据(视频ID) {
      if (!视频ID) return null;
      const 缓存 = 倒赞缓存.get(视频ID);
      if (缓存 && !缓存.失败 && Date.now() - 缓存.fetchedAt < 6e5) {
        logInfo("命中倒赞缓存:", 视频ID, 缓存);
        return 缓存;
      }
      if (缓存 && 缓存.失败 && Date.now() - 缓存.fetchedAt < 6e4) return null;
      try {
        const 点赞数 = 读取点赞数() || 0;
        const 请求地址 = `${RYD_API基础}/votes?videoId=${encodeURIComponent(视频ID)}&likeCount=${点赞数}`;
        logInfo("请求 RYD API:", 请求地址);
        const 响应 = await fetch(请求地址, { method: "GET" });
        if (!响应.ok) throw new Error("HTTP " + 响应.status);
        const 数据 = await 响应.json();
        if (typeof 数据.dislikes !== "number") throw new Error("返回缺少 dislikes");
        const 结果 = {
          dislikes: 数据.dislikes,
          likes: typeof 数据.likes === "number" ? 数据.likes : 0,
          rating: 数据.rating || null,
          fetchedAt: Date.now(),
        };
        倒赞缓存.set(视频ID, 结果);
        logInfo("RYD 返回:", 视频ID, 结果);
        return 结果;
      } catch (错误) {
        logWarn("RYD API 请求失败:", 视频ID, 错误.message);
        if (!倒赞缓存.has(视频ID))
          倒赞缓存.set(视频ID, {
            失败: true,
            fetchedAt: Date.now(),
          });
        return null;
      }
    }
    function 等待多选(选择器列表, timeout = 5e3) {
      return new Promise((resolve) => {
        const 已存在 = 多选查询(选择器列表);
        if (已存在) return resolve(已存在);
        const 观察器 = new MutationObserver(() => {
          const 节点 = 多选查询(选择器列表);
          if (节点) {
            观察器.disconnect();
            resolve(节点);
          }
        });
        观察器.observe(document.body, {
          childList: true,
          subtree: true,
        });
        setTimeout(() => {
          观察器.disconnect();
          resolve(null);
        }, timeout);
      });
    }
    function 创建倒赞文本容器(点赞按钮, 倒赞按钮) {
      if (!点赞按钮 || !倒赞按钮) return null;
      let 模板 = 获取文本模板(点赞按钮);
      let 克隆;
      if (模板) {
        克隆 = 模板.cloneNode(true);
        克隆.setAttribute(倒赞文本标记, "");
        克隆.textContent = "";
      } else {
        克隆 = document.createElement("div");
        克隆.className = "ytSpecButtonShapeNextButtonTextContent ytSpecButtonShapeNextElevatedContent";
        克隆.setAttribute(倒赞文本标记, "");
      }
      克隆.style.setProperty("display", "flex", "important");
      克隆.style.setProperty("align-items", "center", "important");
      克隆.style.setProperty("height", "100%", "important");
      克隆.style.setProperty("padding", "0 4px", "important");
      克隆.style.setProperty("font-size", "14px", "important");
      克隆.style.setProperty("font-weight", "500", "important");
      const 原生按钮 = 获取原生按钮(倒赞按钮);
      if (!原生按钮) return null;
      const 反馈区 = 原生按钮.querySelector("yt-touch-feedback-shape");
      if (反馈区) 原生按钮.insertBefore(克隆, 反馈区);
      else 原生按钮.appendChild(克隆);
      更新倒赞按钮形状(原生按钮);
      return 克隆;
    }
    function 更新倒赞按钮形状(按钮) {
      if (!按钮) return;
      for (const 类名 of 倒赞选择器表.图标按钮类) 按钮.classList.remove(类名);
      for (const 类名 of 倒赞选择器表.图标前置类) 按钮.classList.add(类名);
    }
    function 还原倒赞按钮形状(按钮) {
      if (!按钮) return;
      for (const 类名 of 倒赞选择器表.图标前置类) 按钮.classList.remove(类名);
      for (const 类名 of 倒赞选择器表.图标按钮类) 按钮.classList.add(类名);
    }
    function 创建比例条(点赞数, 倒赞数) {
      const 点赞按钮 = 获取点赞按钮();
      const 倒赞按钮 = 获取倒赞按钮();
      let 宽度px = 100;
      try {
        if (点赞按钮 && 倒赞按钮)
          宽度px =
            parseFloat(window.getComputedStyle(点赞按钮).width) + parseFloat(window.getComputedStyle(倒赞按钮).width);
      } catch (e) {}
      const 总数 = 点赞数 + 倒赞数;
      const 点赞比 = 总数 > 0 ? (点赞数 / 总数) * 100 : 50;
      const 提示文本 = 格式比例提示(点赞数, 倒赞数, 点赞比, 总数 > 0 ? (倒赞数 / 总数) * 100 : 50);
      let 容器 = document.querySelector("[data-ns-ratebar]");
      if (容器) {
        容器.style.width = 宽度px + "px";
        const 条 = 容器.querySelector("#ryd-bar");
        if (条) 条.style.width = 点赞比.toFixed(2) + "%";
        const 条容器 = 容器.querySelector(".ryd-tooltip-bar-container");
        if (条容器) 条容器.title = 提示文本;
        return 容器;
      }
      const 新设计 = !!document.getElementById("comment-teaser");
      容器 = document.createElement("div");
      容器.className = "ryd-tooltip " + (新设计 ? "ryd-tooltip-new-design" : "ryd-tooltip-old-design");
      容器.setAttribute(比例条标记, "");
      容器.style.width = 宽度px + "px";
      const 条容器 = document.createElement("div");
      条容器.className = "ryd-tooltip-bar-container";
      条容器.title = 提示文本;
      const 外条 = document.createElement("div");
      外条.id = "ryd-bar-container";
      外条.style.width = "100%";
      外条.style.height = "2px";
      const 内条 = document.createElement("div");
      内条.id = "ryd-bar";
      内条.style.width = 点赞比.toFixed(2) + "%";
      内条.style.height = "100%";
      外条.appendChild(内条);
      条容器.appendChild(外条);
      容器.appendChild(条容器);
      (获取操作栏() || document.body).appendChild(容器);
      return 容器;
    }
    function 格式比例提示(点赞数, 倒赞数, 点赞比, 倒赞比) {
      let 赞显示 = Math.round(点赞比);
      let 倒显示 = Math.round(倒赞比);
      if (倒赞数 > 0 && 倒显示 === 0) {
        倒显示 = 1;
        赞显示 = 99;
      }
      if (点赞数 > 0 && 赞显示 === 0) {
        赞显示 = 1;
        倒显示 = 99;
      }
      if (赞显示 === 0 && 倒显示 === 0) {
        赞显示 = 50;
        倒显示 = 50;
      }
      return `${格式化数字(点赞数)} / ${格式化数字(倒赞数)}（赞 ${赞显示}% · 倒赞 ${倒显示}%）`;
    }
    function 取比例条点赞数(数据) {
      if (Number.isFinite(数据?.likes)) return 数据.likes;
      return 0;
    }
    function 移除倒赞比例条() {
      document.querySelectorAll("[data-ns-ratebar]").forEach((节点) => 节点.remove());
    }
    function 清除倒赞注入() {
      倒赞当前视频ID = null;
      移除倒赞比例条();
      document.querySelectorAll("[data-ns-dislike-text]").forEach((节点) => {
        const 按钮 = 节点.closest("button") || 节点.parentElement;
        节点.remove();
        if (按钮) 还原倒赞按钮形状(按钮);
      });
      if (倒赞注入观察器) {
        倒赞注入观察器.disconnect();
        倒赞注入观察器 = null;
      }
      if (倒赞拉取定时器) {
        clearTimeout(倒赞拉取定时器);
        倒赞拉取定时器 = null;
      }
      if (倒赞注入防抖定时器) {
        clearTimeout(倒赞注入防抖定时器);
        倒赞注入防抖定时器 = null;
      }
      if (倒赞重连定时器) {
        clearTimeout(倒赞重连定时器);
        倒赞重连定时器 = null;
      }
      logInfo("已清除预测倒赞注入");
    }
    async function 处理预测倒赞() {
      if (!选项.预测倒赞数据) return;
      const 视频ID = 提取视频ID();
      if (!视频ID) return;
      if (是否Shorts()) {
        await 处理Shorts倒赞(视频ID);
        return;
      }
      if (倒赞当前视频ID === 视频ID) {
        修复倒赞文本();
        return;
      }
      倒赞当前视频ID = 视频ID;
      if (倒赞拉取中ID === 视频ID) return;
      倒赞拉取中ID = 视频ID;
      const 数据 = await 拉取倒赞数据(视频ID);
      倒赞拉取中ID = null;
      if (!数据 || 数据.失败) return;
      if (倒赞当前视频ID !== 视频ID || 提取视频ID() !== 视频ID) return;
      if (!(await 等待多选(倒赞选择器表.倒赞按钮, 4e3))) {
        logInfo("未找到倒赞按钮，跳过注入（等待周期定时器重试）");
        return;
      }
      if (倒赞当前视频ID !== 视频ID || 提取视频ID() !== 视频ID) return;
      注入倒赞(数据);
    }
    let 倒赞同步中 = false;
    function 同步倒赞注入(数据) {
      if (!数据 || 数据.失败) return false;
      const 点赞按钮 = 获取点赞按钮();
      const 倒赞按钮 = 获取倒赞按钮();
      if (!倒赞按钮) return false;
      let 写入 = false;
      const 期望文本 = 格式化数字(数据.dislikes);
      let 文本节点 = 获取倒赞文本节点(倒赞按钮);
      if (!文本节点) {
        if (!点赞按钮) return false;
        文本节点 = 创建倒赞文本容器(点赞按钮, 倒赞按钮);
        if (文本节点) 写入 = true;
      }
      if (文本节点) {
        if (文本节点.textContent !== 期望文本 || 文本节点.hasAttribute("is-empty")) {
          文本节点.textContent = 期望文本;
          文本节点.removeAttribute("is-empty");
          写入 = true;
        }
        更新倒赞按钮形状(获取原生按钮(倒赞按钮) || 倒赞按钮);
      }
      if (选项.倒赞比例条) 创建比例条(取比例条点赞数(数据), 数据.dislikes);
      return 写入;
    }
    function 注入倒赞(数据) {
      if (同步倒赞注入(数据)) {
        显示通知("已预测倒赞数据 👎", "success", 2e3);
        logOk("倒赞已注入:", 格式化数字(数据.dislikes));
      } else logInfo("倒赞注入本轮跳过：按钮未就绪或已是正确状态");
      绑定倒赞注入观察器();
    }
    function 修复倒赞文本() {
      const 视频ID = 倒赞当前视频ID;
      if (!视频ID) return;
      const 缓存 = 倒赞缓存.get(视频ID);
      if (!缓存 || 缓存.失败) return;
      同步倒赞注入(缓存);
      绑定倒赞注入观察器();
    }
    let 倒赞注入防抖定时器 = null;
    let 倒赞重连定时器 = null;
    function 绑定倒赞注入观察器() {
      const 观察目标 = 获取操作栏() || document.querySelector("ytd-menu-renderer.ytd-watch-metadata");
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
          if (倒赞注入观察器) 倒赞注入观察器.disconnect();
          倒赞同步中 = true;
          try {
            同步倒赞注入(缓存);
          } finally {
            倒赞同步中 = false;
          }
          clearTimeout(倒赞重连定时器);
          倒赞重连定时器 = setTimeout(() => {
            if (观察目标.isConnected) {
              观察器.观察目标 = 观察目标;
              观察器.observe(观察目标, {
                childList: true,
                subtree: true,
              });
            }
          }, 300);
        }, 50);
      });
      观察器.观察目标 = 观察目标;
      观察器.observe(观察目标, {
        childList: true,
        subtree: true,
        characterData: true,
      });
      倒赞注入观察器 = 观察器;
    }
    async function 处理Shorts倒赞(视频ID) {
      if (倒赞拉取中ID === 视频ID) return;
      倒赞拉取中ID = 视频ID;
      const 数据 = await 拉取倒赞数据(视频ID);
      倒赞拉取中ID = null;
      if (!数据 || 数据.失败) return;
      if (!是否Shorts() || 提取视频ID() !== 视频ID) return;
      const 倒赞按钮 = await 等待多选(倒赞选择器表.倒赞按钮, 4e3);
      if (!倒赞按钮) return;
      if (!是否Shorts() || 提取视频ID() !== 视频ID) return;
      let 文本 = 倒赞按钮.querySelector(".shorts-dislike-count");
      if (!文本) {
        文本 = document.createElement("div");
        文本.className = "shorts-dislike-count";
        文本.style.cssText =
          "text-align:center;font-size:12px;color:var(--yt-spec-text-secondary,#aaa);margin-top:-6px;line-height:1.5;";
        倒赞按钮.appendChild(文本);
      }
      文本.textContent = 格式化数字(数据.dislikes);
      logOk("Shorts 倒赞已注入:", 格式化数字(数据.dislikes));
    }
    function 倒赞导航重置() {
      倒赞当前视频ID = null;
      倒赞拉取中ID = null;
      if (倒赞注入观察器) {
        倒赞注入观察器.disconnect();
        倒赞注入观察器 = null;
      }
      if (选项.预测倒赞数据) {
        clearTimeout(倒赞拉取定时器);
        倒赞拉取定时器 = setTimeout(处理预测倒赞, 600);
      }
    }
    const 赞助API基础 = "https://sponsor.ajay.app";
    const 赞助分类参数 = encodeURIComponent(JSON.stringify(["sponsor", "selfpromo"]));
    const 赞助分类名 = {
      sponsor: "赞助",
      selfpromo: "自主推广",
      interaction: "互动力求",
      intro: "开场",
      outro: "尾声",
      preview: "回顾/预览",
      music_offtopic: "非音乐部分",
    };
    const 赞助段缓存 = new Map();
    let 赞助当前视频ID = null;
    let 赞助拉取中ID = null;
    function 重置赞助状态() {
      赞助当前视频ID = null;
      赞助拉取中ID = null;
      if (赞助段缓存.size > 30) 赞助段缓存.delete(赞助段缓存.keys().next().value);
    }
    async function 拉取赞助段(视频ID) {
      if (赞助拉取中ID === 视频ID) return;
      赞助拉取中ID = 视频ID;
      try {
        const 请求地址 = `${赞助API基础}/api/skipSegments?videoID=${encodeURIComponent(视频ID)}&categories=${赞助分类参数}`;
        const 响应 = await fetch(请求地址, { method: "GET" });
        const 段列表 = 响应.status === 404 ? [] : await 响应.json();
        if (!Array.isArray(段列表)) throw new Error("返回格式异常");
        const 已过滤 = 段列表.filter(
          (段) => 段 && 段.actionType === "skip" && Array.isArray(段.segment) && 段.segment.length === 2
        );
        赞助段缓存.set(视频ID, {
          段列表: 已过滤,
          fetchedAt: Date.now(),
        });
        logInfo("SponsorBlock 拉取完成:", 视频ID, "可跳片段", 已过滤.length, "个");
      } catch (错误) {
        logWarn("SponsorBlock 拉取失败:", 视频ID, 错误.message);
        赞助段缓存.set(视频ID, {
          段列表: [],
          fetchedAt: Date.now(),
        });
      } finally {
        赞助拉取中ID = null;
      }
    }
    function 处理赞助片段() {
      if (!选项.跳过赞助片段) return;
      if (是否Shorts()) return;
      const 视频ID = 提取视频ID();
      if (!视频ID) return;
      if (赞助当前视频ID !== 视频ID) {
        赞助当前视频ID = 视频ID;
        拉取赞助段(视频ID);
      }
      const 缓存 = 赞助段缓存.get(视频ID);
      if (!缓存 || !缓存.段列表 || 缓存.段列表.length === 0) return;
      const 播放器 = document.querySelector("#movie_player") || document.querySelector(".html5-video-player");
      if (播放器处于广告状态(播放器)) return;
      const 播放器API = 获取播放器API(播放器);
      if (!播放器API || typeof 播放器API.getCurrentTime !== "function" || typeof 播放器API.seekTo !== "function")
        return;
      let 当前时间 = NaN;
      try {
        当前时间 = 播放器API.getCurrentTime();
      } catch (e) {
        return;
      }
      if (!Number.isFinite(当前时间)) return;
      for (const 段 of 缓存.段列表)
        if (当前时间 >= 段.segment[0] && 当前时间 < 段.segment[1] - 0.3) {
          try {
            播放器API.seekTo(段.segment[1], true);
          } catch (e) {
            break;
          }
          记录拦截("跳过赞助片段");
          显示通知(`已跳过${赞助分类名[段.category] || "赞助"}片段 ⏭️`, "success", 2e3);
          logOk("赞助片段已跳过:", 段.category, 段.segment);
          break;
        }
    }
    function 绕过年龄限制() {
      if (!选项.年龄限制绕过) return;
      const 年龄关键词 =
        /年龄|年龄限制|年龄验证|age\s*restriction|age-?restricted|confirm\s*your\s*age|verify\s*your\s*age|must be \d+|18\+|未满\s*18|成年/i;
      const 年龄弹窗 = Array.from(document.querySelectorAll("ytd-enforcement-message-view-model")).find((弹窗) => {
        const 文本 = (弹窗.textContent || "").replace(/\s+/g, " ").trim();
        const 是年龄提示 = 年龄关键词.test(文本);
        const 是广告拦截提示 =
          /adblock|allow\s*ads|blocker|ads\s*violate|使用广告拦截器|广告拦截器|允许展示 YouTube 广告|试用 YouTube Premium|将无法播放视频|报告问题/i.test(
            文本
          );
        return 是年龄提示 && !是广告拦截提示;
      });
      if (年龄弹窗) {
        年龄弹窗.remove();
        年龄弹窗最近出现 = Date.now();
        记录拦截("年龄限制绕过");
        显示通知("已绕过年龄限制", "success");
      }
      const 视频 = document.querySelector("video");
      if (视频 && 视频.paused && 视频.readyState === 0 && Date.now() - 年龄弹窗最近出现 < 2e4) {
        年龄卡住计数++;
        if (年龄卡住计数 >= 4) {
          年龄卡住计数 = 0;
          年龄弹窗最近出现 = 0;
          const 视频ID = new URLSearchParams(window.location.search).get("v");
          if (视频ID) {
            logOk("年龄限制视频仍无法播放，跳转无 Cookie 嵌入页");
            window.location.href = `https://www.youtube-nocookie.com/embed/${视频ID}?autoplay=1`;
          }
        }
      } else 年龄卡住计数 = 0;
    }
    let 检测弹窗重载次数 = 0;
    function 解除弹窗滚动锁() {
      if (
        document.querySelector(
          "tp-yt-paper-dialog[opened], tp-yt-paper-dialog-bottom-sheet[opened], tp-yt-iron-overlay[opened]"
        )
      )
        return;
      let 已清 = false;
      if (document.body.classList.contains("iron-disable-scroll")) {
        document.body.classList.remove("iron-disable-scroll");
        已清 = true;
      }
      if (document.body.style.overflow === "hidden") {
        document.body.style.overflow = "";
        已清 = true;
      }
      if (document.documentElement.style.overflow === "hidden") {
        document.documentElement.style.overflow = "";
        已清 = true;
      }
      if (已清) logInfo("检测弹窗处理：已清掉弹窗残留的滚动锁");
    }
    function 找弹窗关闭按钮(根) {
      for (const 节点 of 根.querySelectorAll("#dismiss-button")) {
        if (节点.matches("button, a, tp-yt-paper-button, yt-button-shape")) return 节点;
        const 可点元素 = 节点.querySelector("button, a, tp-yt-paper-button");
        if (可点元素) return 可点元素;
      }
      return null;
    }
    function 重载或替换被拦截的播放器() {
      const 视频ID = 提取视频ID();
      if (!视频ID) return;
      const 起点 = Math.max(0, Math.floor(正片进度快照));
      const 播放器API = 获取播放器API();
      if (检测弹窗重载次数 < 2 && 播放器API && typeof 播放器API.loadVideoByPlayerVars === "function") {
        检测弹窗重载次数++;
        try {
          播放器API.loadVideoByPlayerVars({
            videoId: 视频ID,
            start: 起点,
          });
          logOk("播放器内嵌的拦截提示已移除，已重载正片（第 " + 检测弹窗重载次数 + " 次）");
          return;
        } catch (e) {
          检测弹窗重载次数--;
        }
      }
      if (document.getElementById("ns-embed-fallback")) return;
      const 错误屏 = document.querySelector("#movie_player #error-screen");
      if (!错误屏) return;
      const 嵌入页 = document.createElement("iframe");
      嵌入页.id = "ns-embed-fallback";
      嵌入页.setAttribute(
        "allow",
        "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
      );
      嵌入页.setAttribute("allowfullscreen", "");
      嵌入页.style.cssText = "position:absolute;inset:0;width:100%;height:100%;border:0;z-index:1000;";
      嵌入页.src =
        "https://www.youtube-nocookie.com/embed/" +
        encodeURIComponent(视频ID) +
        "?autoplay=1&modestbranding=1&start=" +
        起点;
      错误屏.appendChild(嵌入页);
      logOk("重载后仍被拦截，已把播放器换成无 Cookie 嵌入页");
      显示通知("已切换到嵌入播放器绕过拦截 📺", "warning", 4e3);
    }
    function 处理检测弹窗() {
      if (!选项.检测弹窗处理) return;
      if (Date.now() < 检测弹窗冷却至) return;
      const 弹窗列表 = document.querySelectorAll("ytd-enforcement-message-view-model");
      if (弹窗列表.length === 0) return;
      let 已处理 = false;
      let 在播放器内 = false;
      弹窗列表.forEach((弹窗) => {
        const 文本 = (弹窗.textContent || "").replace(/\s+/g, " ").trim();
        if (
          !/adblock|ad\s*blocker|blocker|ads?\s*violate|广告拦截|不允许.*广告|允许展示.*广告|将无法播放|terms of service/i.test(
            文本
          )
        )
          return;
        const 自带关闭 = 找弹窗关闭按钮(弹窗);
        if (自带关闭 && 弹窗.dataset.ns已点关闭 !== "1") {
          弹窗.dataset.ns已点关闭 = "1";
          try {
            自带关闭.click();
            已处理 = true;
            return;
          } catch (e) {}
        }
        在播放器内 = 在播放器内 || !!(弹窗.closest && 弹窗.closest("#movie_player"));
        (弹窗.closest("tp-yt-paper-dialog") || 弹窗).remove();
        已处理 = true;
      });
      if (!已处理) return;
      document.querySelectorAll("tp-yt-iron-overlay-backdrop").forEach((遮罩) => 遮罩.remove());
      解除弹窗滚动锁();
      检测弹窗冷却至 = Date.now() + 3e3;
      记录拦截("检测弹窗处理");
      显示通知("已关闭广告拦截检测弹窗 🛡️", "success");
      if (在播放器内) {
        重载或替换被拦截的播放器();
        return;
      }
      const 播放器API = 获取播放器API();
      if (播放器API && typeof 播放器API.playVideo === "function")
        try {
          播放器API.playVideo();
        } catch (e) {}
      else {
        const 视频 = document.querySelector("video");
        if (视频 && 视频.paused) 视频.play().catch(() => {});
      }
    }
    const 暂停确认已点 = new WeakMap();
    function 找继续观看按钮(确认框) {
      const 按钮列表 = Array.from(确认框.querySelectorAll("button, tp-yt-paper-button"));
      if (按钮列表.length === 1) return 按钮列表[0];
      let 退路 = null;
      for (const 按钮 of 按钮列表) {
        if (!退路 && 按钮.closest("#confirm-button")) 退路 = 按钮;
        if (/^(是|继续|确认|确定|好的|yes|continue|ok)/i.test((按钮.textContent || "").trim())) return 按钮;
      }
      return 退路 || 确认框.querySelector("#confirm-button button") || 确认框.querySelector("#confirm-button");
    }
    function 处理暂停确认() {
      if (!选项.暂停确认消除) return;
      document
        .querySelectorAll("yt-confirm-dialog-renderer, yt-you-there-renderer, ytd-you-there-renderer")
        .forEach((确认框) => {
          const 文本 = (确认框.textContent || "").slice(0, 300);
          if (!/是否继续观看|仍在观看|继续观看|还在看|Continue watching|Still watching|Are you there/i.test(文本))
            return;
          const 记录 = 暂停确认已点.get(确认框) || {
            次数: 0,
            上次时间: 0,
          };
          if (记录.次数 >= 2 || Date.now() - 记录.上次时间 < 2e3) return;
          const 确认按钮 = 找继续观看按钮(确认框);
          if (!确认按钮) return;
          暂停确认已点.set(确认框, {
            次数: 记录.次数 + 1,
            上次时间: Date.now(),
          });
          确认按钮.click();
          logOk("已自动确认「继续观看」弹窗");
        });
    }
    function 取音轨ID(音轨) {
      return (音轨 && 音轨.audioTrackId) || (音轨 && Object.values(音轨).find((p) => p && p.id)?.id) || null;
    }
    function 防止自动配音() {
      if (!选项.防自动配音) return;
      const 播放器API = 获取播放器API();
      if (
        !播放器API ||
        typeof 播放器API.getAvailableAudioTracks !== "function" ||
        typeof 播放器API.setAudioTrack !== "function" ||
        typeof 播放器API.getPlayerResponse !== "function"
      )
        return;
      try {
        const 渲染器 = 播放器API.getPlayerResponse()?.captions?.playerCaptionsTracklistRenderer;
        const 原始音轨ID = 渲染器?.audioTracks?.[渲染器?.defaultAudioTrackIndex]?.audioTrackId;
        if (!原始音轨ID) return;
        if (取音轨ID(typeof 播放器API.getAudioTrack === "function" ? 播放器API.getAudioTrack() : null) === 原始音轨ID)
          return;
        const 原始音轨 = (播放器API.getAvailableAudioTracks() || []).find((音轨) => 取音轨ID(音轨) === 原始音轨ID);
        if (!原始音轨) return;
        播放器API.setAudioTrack(原始音轨);
        logOk("防止自动配音：已切回原始语言音轨");
        const 视频ID = 提取视频ID();
        if (视频ID && 已配音通知视频ID !== 视频ID) {
          已配音通知视频ID = 视频ID;
          显示通知("已恢复原始语言音轨 🗣️", "success", 2e3);
        }
      } catch (e) {
        logWarn("防止自动配音处理失败:", e);
      }
    }
    function 安装长按倍速() {
      if (长按倍速已安装) return;
      长按倍速已安装 = true;
      const 取主视频 = () => document.querySelector("#movie_player video") || document.querySelector("video");
      window.addEventListener("keydown", (e) => {
        if (!选项.长按倍速) return;
        if (e.code !== "KeyZ" || e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
        const 目标 = e.target;
        if (目标 && (目标.tagName === "INPUT" || 目标.tagName === "TEXTAREA" || 目标.isContentEditable)) return;
        const 视频 = 取主视频();
        if (!视频 || 视频.paused || 长按倍速原速 !== null) return;
        长按倍速原速 = 视频.playbackRate || 1;
        try {
          视频.playbackRate = 2;
        } catch (err) {
          长按倍速原速 = null;
          return;
        }
        显示通知("已临时 2 倍速 ⏩（松开 Z 恢复）", "info", 1200);
      });
      window.addEventListener("keyup", (e) => {
        if (e.code !== "KeyZ" || 长按倍速原速 === null) return;
        const 视频 = 取主视频();
        if (视频)
          try {
            视频.playbackRate = 长按倍速原速;
          } catch (err) {}
        长按倍速原速 = null;
      });
      window.addEventListener("blur", () => {
        if (长按倍速原速 === null) return;
        const 视频 = 取主视频();
        if (视频)
          try {
            视频.playbackRate = 长按倍速原速;
          } catch (err) {}
        长按倍速原速 = null;
      });
    }
    function 安装新标签页打开() {
      if (新标签页已安装) return;
      新标签页已安装 = true;
      document.addEventListener(
        "click",
        (e) => {
          if (!选项.新标签页打开) return;
          if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
          const 链接 = e.target.closest && e.target.closest("a[href]");
          if (!链接) return;
          const 路径 = 链接.getAttribute("href") || "";
          if (!/^\/(watch\?|shorts\/|live\/)/.test(路径)) return;
          e.preventDefault();
          e.stopPropagation();
          window.open(location.origin + 路径, "_blank");
        },
        true
      );
    }
    function 应用付费推广设置() {
      const 根节点 = document.documentElement;
      if (选项.隐藏付费推广) 根节点.setAttribute("data-ns-hide-promo", "");
      else 根节点.removeAttribute("data-ns-hide-promo");
    }
    function 处理中文字幕() {
      if (!选项.自动中文字幕) return;
      const 视频ID = 提取视频ID();
      if (!视频ID || 中字幕处理视频ID === 视频ID) return;
      const 播放器API = 获取播放器API();
      if (!播放器API || typeof 播放器API.getOption !== "function" || typeof 播放器API.setOption !== "function") return;
      try {
        const 轨道列表 = 播放器API.getOption("captions", "tracklist") || [];
        if (!轨道列表.length) return;
        const 当前轨 = 播放器API.getOption("captions", "track");
        if (
          当前轨 &&
          ((当前轨.languageCode && /^zh/i.test(当前轨.languageCode)) ||
            (当前轨.translationLanguage && /^zh/i.test(当前轨.translationLanguage.languageCode || "")))
        ) {
          中字幕处理视频ID = 视频ID;
          return;
        }
        const 翻译语言 = 播放器API.getOption("captions", "translationLanguages") || [];
        const 中文语言 =
          翻译语言.find((l) => l && (l.languageCode === "zh-CN" || l.languageCode === "zh-Hans")) ||
          翻译语言.find((l) => l && l.languageName && JSON.stringify(l.languageName).includes("中文"));
        if (中文语言)
          播放器API.setOption("captions", "track", {
            ...轨道列表[0],
            translationLanguage: 中文语言,
          });
        else 播放器API.setOption("captions", "track", 轨道列表[0]);
        中字幕处理视频ID = 视频ID;
        显示通知("已开启中文字幕 🈶", "success", 2e3);
        logOk("自动中文字幕：已启用");
      } catch (e) {
        logWarn("自动中文字幕处理失败:", e);
        中字幕处理视频ID = 视频ID;
      }
    }
    function 相对文本转日期(文本) {
      const 匹配 = 文本.match(
        /(\d+)\s*(秒|分鐘|分钍|分钟|小時|小时|天|日|週|周|星期|weeks?|days?|hours?|minutes?|seconds?|months?|years?|個月|个月|年)/i
      );
      if (!匹配) return null;
      const 数量 = parseInt(匹配[1], 10);
      const 单位 = 匹配[2].toLowerCase();
      const 现在 = Date.now();
      const 分 = 6e4,
        时 = 36e5,
        天 = 864e5;
      if (/秒|second/i.test(单位)) return new Date(现在 - 数量 * 1e3);
      if (/分|minute/i.test(单位)) return new Date(现在 - 数量 * 分);
      if (/时|hour/i.test(单位)) return new Date(现在 - 数量 * 时);
      if (/天|日|day/i.test(单位)) return new Date(现在 - 数量 * 天);
      if (/週|周|星期|week/i.test(单位)) return new Date(现在 - 数量 * 7 * 天);
      if (/月|month/i.test(单位)) return new Date(现在 - 数量 * 30 * 天);
      if (/年|year/i.test(单位)) return new Date(现在 - 数量 * 365 * 天);
      return null;
    }
    function 处理绝对日期() {
      if (!选项.绝对日期显示) return;
      document
        .querySelectorAll("yt-formatted-string[aria-label], .yt-time-badge, .ytContentMetadataViewModelMetadataText")
        .forEach((元素) => {
          const 当前文本 = (元素.textContent || "").trim();
          if (!当前文本 || 当前文本.length > 40) return;
          if (/\(\d{4}-\d{2}-\d{2}\)\s*$/.test(当前文本)) return;
          const 日期 = 相对文本转日期(元素.getAttribute("aria-label") || 当前文本) || 相对文本转日期(当前文本);
          if (!日期) return;
          const 日期文本 = `${日期.getFullYear()}-${String(日期.getMonth() + 1).padStart(2, "0")}-${String(日期.getDate()).padStart(2, "0")}`;
          if (当前文本.includes(日期文本)) {
            元素.dataset.nsAbsDate = 当前文本;
            return;
          }
          元素.textContent = 当前文本 + " (" + 日期文本 + ")";
          元素.dataset.nsAbsDate = 当前文本;
        });
    }
    function 撤销绝对日期() {
      document.querySelectorAll("[data-ns-abs-date]").forEach((元素) => {
        元素.textContent = 元素.dataset.nsAbsDate;
        delete 元素.dataset.nsAbsDate;
      });
    }
    let 默认倍速已应用视频ID = null;
    const 自动连播状态 = {
      视频ID: null,
      已完成: false,
      尝试次数: 0,
      上次尝试: 0,
    };
    function 应用默认倍速() {
      if (选项.默认倍速 === 1) return;
      const 视频ID = 提取视频ID();
      if (!视频ID || 默认倍速已应用视频ID === 视频ID) return;
      const 视频 = document.querySelector("#movie_player video") || document.querySelector("video");
      if (!视频) return;
      if (播放器处于广告状态(document.querySelector("#movie_player") || document.querySelector(".html5-video-player")))
        return;
      if (!视频.duration || 视频.duration <= 0) return;
      const 当前 = 视频.playbackRate;
      if (当前 !== 1 && Math.abs(当前 - 选项.默认倍速) > 0.01) {
        默认倍速已应用视频ID = 视频ID;
        return;
      }
      try {
        视频.playbackRate = 选项.默认倍速;
      } catch (e) {
        return;
      }
      默认倍速已应用视频ID = 视频ID;
      logInfo("默认倍速已应用:", 选项.默认倍速 + "x");
    }
    let Shorts跳转中 = false;
    function 处理Shorts跳转() {
      if (!选项.Shorts转普通视频) return;
      if (!是否Shorts()) return;
      const 视频ID = 提取视频ID();
      if (!视频ID || Shorts跳转中) return;
      Shorts跳转中 = true;
      显示通知("Shorts 已转普通视频 📺", "info", 1500);
      location.replace("/watch?v=" + 视频ID);
      setTimeout(() => {
        Shorts跳转中 = false;
      }, 3e3);
    }
    function 应用悬停预览设置() {
      const 根节点 = document.documentElement;
      if (选项.阻止悬停预览) 根节点.setAttribute("data-ns-no-hover-preview", "");
      else 根节点.removeAttribute("data-ns-no-hover-preview");
    }
    function 应用片尾推荐卡设置() {
      const 根节点 = document.documentElement;
      if (选项.隐藏片尾推荐卡) 根节点.setAttribute("data-ns-hide-endscreen", "");
      else 根节点.removeAttribute("data-ns-hide-endscreen");
    }
    function 自动连播开关开着(开关) {
      const 内层 = 开关.querySelector(".ytp-autonav-toggle-button");
      if (内层) return 内层.getAttribute("aria-checked") === "true";
      return 开关.getAttribute("aria-pressed") === "true";
    }
    function 关闭自动连播() {
      if (!选项.关闭自动连播) return;
      const 视频ID = 提取视频ID();
      if (!视频ID) return;
      if (自动连播状态.视频ID !== 视频ID) {
        自动连播状态.视频ID = 视频ID;
        自动连播状态.已完成 = false;
        自动连播状态.尝试次数 = 0;
        自动连播状态.上次尝试 = 0;
      }
      if (自动连播状态.已完成) return;
      const 开关 =
        document.querySelector("#movie_player .ytp-autoplay-toggle, #movie_player .ytp-autonav-toggle") ||
        document.querySelector(".ytp-autoplay-toggle, .ytp-autonav-toggle");
      if (!开关) return;
      if (!自动连播开关开着(开关)) {
        自动连播状态.已完成 = true;
        return;
      }
      const 布局 = document.querySelector("ytd-watch-flexy");
      const 播放器API = 获取播放器API();
      if (
        !布局 ||
        布局.getAttribute("video-id") !== 视频ID ||
        !播放器API ||
        typeof 播放器API.getPlayerState !== "function" ||
        播放器API.getPlayerState() !== 1
      )
        return;
      if (自动连播状态.尝试次数 >= 3) {
        自动连播状态.已完成 = true;
        return;
      }
      const 现在 = Date.now();
      if (现在 - 自动连播状态.上次尝试 < 1500) return;
      自动连播状态.尝试次数++;
      自动连播状态.上次尝试 = 现在;
      开关.click();
      logInfo("自动关闭连播：第 " + 自动连播状态.尝试次数 + " 次点击");
    }
    const 剧场状态 = {
      视频ID: null,
      已完成: false,
      尝试次数: 0,
      上次尝试: 0,
    };
    function 处理自动剧场() {
      if (!选项.自动剧场模式) return;
      if (是否Shorts()) return;
      const 视频ID = 提取视频ID();
      if (!视频ID) return;
      if (剧场状态.视频ID !== 视频ID) {
        剧场状态.视频ID = 视频ID;
        剧场状态.已完成 = false;
        剧场状态.尝试次数 = 0;
        剧场状态.上次尝试 = 0;
      }
      if (剧场状态.已完成) return;
      const 布局 = document.querySelector("ytd-watch-flexy");
      if (!布局 || 布局.getAttribute("video-id") !== 视频ID) return;
      if (布局.hasAttribute("theater")) {
        剧场状态.已完成 = true;
        return;
      }
      if (剧场状态.尝试次数 >= 3) {
        剧场状态.已完成 = true;
        return;
      }
      const 现在 = Date.now();
      if (现在 - 剧场状态.上次尝试 < 1500) return;
      const 剧场按钮 = document.querySelector("#movie_player .ytp-size-button");
      if (!剧场按钮) return;
      剧场状态.尝试次数++;
      剧场状态.上次尝试 = 现在;
      剧场按钮.click();
      logInfo("自动剧场模式：第 " + 剧场状态.尝试次数 + " 次尝试切换");
    }
    const 直播聊天状态 = {
      视频ID: null,
      已处理: false,
      上次展开: false,
      最近可信输入: 0,
      首次展开: 0,
      上次点击: 0,
    };
    let 直播聊天监听已安装 = false;
    function 安装直播聊天监听() {
      if (直播聊天监听已安装) return;
      直播聊天监听已安装 = true;
      const 记录输入 = (e) => {
        if (e.isTrusted) 直播聊天状态.最近可信输入 = Date.now();
      };
      document.addEventListener("pointerdown", 记录输入, true);
      document.addEventListener("keydown", 记录输入, true);
    }
    function 处理隐藏直播聊天() {
      if (!选项.隐藏直播聊天) return;
      const 视频ID = 提取视频ID();
      if (!视频ID) return;
      if (直播聊天状态.视频ID !== 视频ID) {
        直播聊天状态.视频ID = 视频ID;
        直播聊天状态.已处理 = false;
        直播聊天状态.上次展开 = false;
        直播聊天状态.最近可信输入 = 0;
        直播聊天状态.首次展开 = 0;
        直播聊天状态.上次点击 = 0;
      }
      if (直播聊天状态.已处理) return;
      const 面板 = document.querySelector("ytd-live-chat-frame#chat");
      if (!面板) return;
      if (!!面板.hasAttribute("collapsed")) {
        直播聊天状态.上次展开 = false;
        return;
      }
      const 现在 = Date.now();
      if (!直播聊天状态.上次展开) {
        直播聊天状态.上次展开 = true;
        直播聊天状态.首次展开 = 现在;
        if (现在 - 直播聊天状态.最近可信输入 < 1500) {
          直播聊天状态.已处理 = true;
          return;
        }
      }
      if (现在 - 直播聊天状态.首次展开 > 8e3) {
        直播聊天状态.已处理 = true;
        return;
      }
      if (现在 - 直播聊天状态.上次点击 < 1e3) return;
      let 已点 = false;
      try {
        const 聊天文档 = 面板.querySelector("#chatframe")?.contentDocument;
        const 关闭按钮 = 聊天文档 && 聊天文档.querySelector("yt-live-chat-header-renderer #close-button button");
        if (关闭按钮) {
          关闭按钮.click();
          已点 = true;
        }
      } catch (e) {}
      if (!已点) {
        const 回退按钮 = 面板.querySelector("#show-hide-button:not([hidden]) button");
        if (回退按钮) {
          回退按钮.click();
          已点 = true;
        }
      }
      if (!已点) return;
      直播聊天状态.上次点击 = 现在;
      logInfo("默认隐藏直播聊天：已点收起");
    }
    const 预告片容器选择器 = 'ytd-channel-video-player-renderer, #c4-player, ytd-player[context*="CHANNEL_TRAILER"]';
    const 预告片视频选择器 = 预告片容器选择器
      .split(",")
      .map((选择器) => 选择器.trim() + " video")
      .join(", ");
    let 预告片用户点播 = false;
    let 预告片监听已安装 = false;
    function 安装频道预告片监听() {
      if (预告片监听已安装) return;
      预告片监听已安装 = true;
      document.addEventListener(
        "pointerdown",
        (e) => {
          if (e.isTrusted && e.target.closest && e.target.closest(预告片容器选择器)) 预告片用户点播 = true;
        },
        true
      );
      document.addEventListener(
        "play",
        (e) => {
          if (!选项.阻止频道预告片 || 预告片用户点播) return;
          const 视频 = e.target;
          if (视频.closest && 视频.closest(预告片容器选择器))
            try {
              视频.pause();
            } catch (err) {}
        },
        true
      );
    }
    function 处理频道预告片() {
      if (!选项.阻止频道预告片 || 预告片用户点播) return;
      document.querySelectorAll(预告片视频选择器).forEach((视频) => {
        if (!视频.paused)
          try {
            视频.pause();
          } catch (e) {}
      });
    }
    function 应用Shorts隐藏设置() {
      const 根节点 = document.documentElement;
      if (选项.隐藏Shorts栏) 根节点.setAttribute("data-ns-hide-shorts-shelf", "");
      else 根节点.removeAttribute("data-ns-hide-shorts-shelf");
      if (选项.隐藏Shorts入口) 根节点.setAttribute("data-ns-hide-shorts-entry", "");
      else 根节点.removeAttribute("data-ns-hide-shorts-entry");
    }
    const 播放器按钮图标 = {
      循环: ["m17 2 4 4-4 4", "M3 11v-1a4 4 0 0 1 4-4h14", "m7 22-4-4 4-4", "M21 13v1a4 4 0 0 1-4 4H3"],
      截图: [
        "M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z",
        "M15 13a3 3 0 1 1-6 0 3 3 0 0 1 6 0z",
      ],
      字幕: [
        "M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z",
        "M14 2v4a2 2 0 0 0 2 2h4",
        "M16 13H8",
        "M16 17H8",
      ],
      纯文本: ["M17 10H3", "M21 6H3", "M21 14H3", "M17 18H3"],
      旋转: ["M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8", "M21 3v5h-5"],
    };
    function 创建线形图标(路径列表) {
      const 命名空间 = "http://www.w3.org/2000/svg";
      const 图标 = document.createElementNS(命名空间, "svg");
      图标.setAttribute("fill", "none");
      图标.setAttribute("height", "24");
      图标.setAttribute("viewBox", "0 0 24 24");
      图标.setAttribute("width", "24");
      路径列表.forEach((数据) => {
        const 线 = document.createElementNS(命名空间, "path");
        线.setAttribute("d", 数据);
        线.style.cssText = "fill:none;stroke:#fff;stroke-width:2;stroke-linecap:round;stroke-linejoin:round";
        图标.appendChild(线);
      });
      return 图标;
    }
    let 提示气泡 = null;
    let 提示按钮 = null;
    let 提示定时器 = null;
    function 隐藏播放器提示() {
      if (提示定时器) {
        clearTimeout(提示定时器);
        提示定时器 = null;
      }
      提示按钮 = null;
      if (提示气泡) 提示气泡.style.display = "none";
    }
    function 显示播放器提示(按钮) {
      const 播放器 = 按钮.closest("#movie_player");
      if (!播放器) return;
      if (!提示气泡 || !提示气泡.isConnected) {
        提示气泡 = document.createElement("div");
        提示气泡.className = "ytp-tooltip ytp-bottom ns-player-tooltip";
        提示气泡.setAttribute("data-layer", "4");
        const 包裹 = document.createElement("div");
        包裹.className = "ytp-tooltip-text-wrapper";
        const 标题栏 = document.createElement("div");
        标题栏.className = "ytp-tooltip-title";
        标题栏.appendChild(document.createElement("span"));
        const 文本栏 = document.createElement("div");
        文本栏.className = "ytp-tooltip-bottom-text";
        const 文本 = document.createElement("span");
        文本.className = "ytp-tooltip-text";
        文本栏.appendChild(文本);
        包裹.appendChild(标题栏);
        包裹.appendChild(文本栏);
        提示气泡.appendChild(包裹);
        提示气泡.style.cssText = "display:none;max-width:300px;opacity:1;";
        播放器.appendChild(提示气泡);
      }
      提示按钮 = 按钮;
      提示气泡.querySelector(".ytp-tooltip-text").textContent = 按钮.getAttribute("data-tooltip-title") || "";
      提示气泡.style.display = "block";
      const 播放器矩形 = 播放器.getBoundingClientRect();
      const 按钮矩形 = 按钮.getBoundingClientRect();
      const 居中左 = 按钮矩形.left - 播放器矩形.left + 按钮矩形.width / 2 - 提示气泡.offsetWidth / 2;
      提示气泡.style.left = Math.max(4, Math.min(居中左, 播放器矩形.width - 提示气泡.offsetWidth - 4)) + "px";
      提示气泡.style.top = 按钮矩形.top - 播放器矩形.top - 提示气泡.offsetHeight - 22 + "px";
    }
    function 绑定播放器提示(按钮) {
      按钮.addEventListener("pointerenter", (e) => {
        if (e.pointerType === "touch") return;
        隐藏播放器提示();
        提示按钮 = 按钮;
        提示定时器 = setTimeout(() => {
          提示定时器 = null;
          if (按钮.isConnected && 提示按钮 === 按钮) 显示播放器提示(按钮);
        }, 200);
      });
      按钮.addEventListener("pointerleave", 隐藏播放器提示);
      按钮.addEventListener("focus", () => 显示播放器提示(按钮));
      按钮.addEventListener("blur", 隐藏播放器提示);
    }
    function 更新按钮提示(按钮, 文本) {
      按钮.setAttribute("aria-label", 文本);
      按钮.setAttribute("data-tooltip-title", 文本);
      if (提示气泡 && 提示按钮 === 按钮 && 提示气泡.style.display !== "none") 显示播放器提示(按钮);
    }
    function 格式化时间(秒) {
      const 总秒 = Math.max(0, Math.floor(Number(秒) || 0));
      const 补零 = (n) => String(n).padStart(2, "0");
      const 时 = Math.floor(总秒 / 3600),
        分 = Math.floor((总秒 % 3600) / 60),
        余秒 = 总秒 % 60;
      return (时 > 0 ? 时 + ":" : "") + 补零(分) + ":" + 补零(余秒);
    }
    function 移除播放器按钮() {
      隐藏播放器提示();
      document.querySelectorAll("#movie_player .ns-player-btn").forEach((节点) => 节点.remove());
      关闭字幕导出菜单();
    }
    function 创建播放器按钮(类名, 提示, 图标, 点击处理, 右键处理) {
      const 按钮 = document.createElement("button");
      按钮.type = "button";
      按钮.className = "ytp-button ns-player-btn " + 类名;
      按钮.setAttribute("aria-label", 提示);
      按钮.setAttribute("data-tooltip-title", 提示);
      按钮.appendChild(创建线形图标(图标));
      按钮.addEventListener("click", (e) => {
        e.stopPropagation();
        隐藏播放器提示();
        点击处理(e);
      });
      if (右键处理)
        按钮.addEventListener("contextmenu", (e) => {
          e.preventDefault();
          e.stopPropagation();
          右键处理();
        });
      绑定播放器提示(按钮);
      return 按钮;
    }
    function 读循环状态(播放器API, 视频) {
      if (播放器API && typeof 播放器API.getLoopVideo === "function") return !!播放器API.getLoopVideo();
      return !!(视频 && 视频.loop);
    }
    function 同步循环按钮状态() {
      const 按钮 = document.querySelector("#movie_player .ns-player-loop");
      if (!按钮) return;
      const 播放器 = 按钮.closest("#movie_player") || document.querySelector(".html5-video-player");
      const 开 = 读循环状态(获取播放器API(播放器), 播放器 && 播放器.querySelector("video"));
      按钮.setAttribute("aria-pressed", String(开));
      更新按钮提示(按钮, 开 ? "取消单曲循环" : "单曲循环");
    }
    function 注入播放器按钮() {
      const 要循环 = 选项.单曲循环按钮,
        要截图 = 选项.截图按钮,
        要导出 = 选项.字幕导出按钮,
        要旋转 = 选项.画面旋转按钮;
      const 控制栏 = document.querySelector("#movie_player .ytp-right-controls");
      if (!控制栏) return;
      if (!要循环 && !要截图 && !要导出 && !要旋转) {
        if (控制栏.querySelector(".ns-player-btn")) 移除播放器按钮();
        return;
      }
      if (控制栏.querySelector(".ns-player-btn")) {
        if (提示按钮 && !提示按钮.isConnected) 隐藏播放器提示();
        同步播放器按钮状态();
        return;
      }
      const 锚点 = 控制栏.firstElementChild;
      const 新按钮 = [];
      if (要循环) 新按钮.push(创建播放器按钮("ns-player-loop", "单曲循环", 播放器按钮图标.循环, 切换单曲循环));
      if (要截图) 新按钮.push(创建播放器按钮("ns-player-shot", "视频截图", 播放器按钮图标.截图, 视频截图));
      if (要导出)
        新按钮.push(创建播放器按钮("ns-player-sub-export", "导出字幕", 播放器按钮图标.字幕, 切换字幕导出菜单));
      if (要旋转) 新按钮.push(创建播放器按钮("ns-player-rotate", "旋转画面", 播放器按钮图标.旋转, 旋转画面, 切换镜像));
      新按钮.forEach((按钮) => 控制栏.insertBefore(按钮, 锚点));
      同步播放器按钮状态();
      logInfo("播放器工具条按钮已注入");
    }
    function 同步播放器按钮状态() {
      同步循环按钮状态();
      同步旋转按钮状态();
    }
    function 切换单曲循环() {
      const 播放器 = document.querySelector("#movie_player") || document.querySelector(".html5-video-player");
      if (!播放器) return;
      const 播放器API = 获取播放器API(播放器);
      const 视频 = 播放器.querySelector("video");
      const 目标 = !读循环状态(播放器API, 视频);
      try {
        if (播放器API && typeof 播放器API.setLoopVideo === "function") 播放器API.setLoopVideo(目标);
        else if (视频) 视频.loop = 目标;
      } catch (e) {
        logWarn("单曲循环切换失败:", e);
        return;
      }
      同步循环按钮状态();
      显示通知(目标 ? "单曲循环：开 🔁" : "单曲循环：关", "info", 1200);
    }
    function 视频截图() {
      const 播放器 = document.querySelector("#movie_player") || document.querySelector(".html5-video-player");
      const 视频 = 播放器 && (播放器.querySelector("video.html5-main-video") || 播放器.querySelector("video"));
      if (!视频 || !视频.videoWidth) {
        显示通知("视频尚未就绪，无法截图 ⚠️", "warning", 2e3);
        return;
      }
      const 画布 = document.createElement("canvas");
      画布.width = 视频.videoWidth;
      画布.height = 视频.videoHeight;
      try {
        画布.getContext("2d").drawImage(视频, 0, 0, 画布.width, 画布.height);
        画布.toBlob((数据块) => {
          if (!数据块) {
            显示通知("截图失败，详见控制台 ⚠️", "warning");
            return;
          }
          下载文件(
            URL.createObjectURL(数据块),
            `${取视频标题()} ${格式化时间(视频.currentTime).replace(/:/g, "-")}.png`
          );
          显示通知("已保存视频截图 📷", "success", 2e3);
        }, "image/png");
      } catch (e) {
        logWarn("视频截图失败:", e);
        显示通知("截图失败：画面受保护或被浏览器拦截 ⚠️", "warning", 2500);
      }
    }
    function 取视频标题() {
      const 播放器API = 获取播放器API();
      let 标题 = "YouTube";
      try {
        const 数据 = 播放器API && typeof 播放器API.getVideoData === "function" ? 播放器API.getVideoData() : null;
        if (数据 && 数据.title) 标题 = String(数据.title);
      } catch (e) {}
      return (
        标题
          .replace(/[\\/:*?"<>|]/g, "_")
          .trim()
          .slice(0, 80) || "YouTube"
      );
    }
    function 下载文件(地址, 文件名) {
      const 链接 = document.createElement("a");
      链接.href = 地址;
      链接.download = 文件名;
      document.body.appendChild(链接);
      链接.click();
      链接.remove();
      setTimeout(() => URL.revokeObjectURL(地址), 5e3);
    }
    function 下载文本文件(文本, 文件名, 类型) {
      下载文件(URL.createObjectURL(new Blob(["﻿" + 文本], { type: 类型 })), 文件名);
    }
    const 旋转状态 = {
      角度: 0,
      镜像: false,
    };
    function 同步旋转按钮状态() {
      const 按钮 = document.querySelector("#movie_player .ns-player-rotate");
      if (!按钮) return;
      const 生效 = 旋转状态.角度 !== 0 || 旋转状态.镜像;
      按钮.setAttribute("aria-pressed", String(生效));
      const 状态文字 = [];
      if (旋转状态.角度) 状态文字.push("已旋转 " + 旋转状态.角度 + "°");
      if (旋转状态.镜像) 状态文字.push("已镜像");
      更新按钮提示(按钮, (状态文字.length ? 状态文字.join("，") : "旋转画面") + "（右键切换镜像）");
    }
    function 应用画面旋转() {
      const 播放器 = document.querySelector("#movie_player");
      const 视频 = 播放器 && 播放器.querySelector("video.html5-main-video");
      if (!播放器 || !视频) return;
      if (旋转状态.角度 === 0 && !旋转状态.镜像) 播放器.classList.remove("ns-rotated");
      else {
        let 缩放 = 1;
        if (旋转状态.角度 % 180 !== 0 && 视频.clientWidth > 0 && 视频.clientHeight > 0)
          缩放 = Math.min(播放器.clientWidth / 视频.clientHeight, 播放器.clientHeight / 视频.clientWidth, 1);
        播放器.style.setProperty("--ns-rot", "rotate(" + 旋转状态.角度 + "deg)");
        播放器.style.setProperty("--ns-rot-scale", String(缩放));
        播放器.style.setProperty("--ns-rot-mirror", 旋转状态.镜像 ? "scaleX(-1)" : "scaleX(1)");
        播放器.classList.add("ns-rotated");
      }
      同步旋转按钮状态();
    }
    function 按需重算画面旋转() {
      if (旋转状态.角度 === 0 && !旋转状态.镜像) return;
      应用画面旋转();
    }
    function 旋转画面() {
      旋转状态.角度 = (旋转状态.角度 + 90) % 360;
      应用画面旋转();
      显示通知("画面已旋转 " + 旋转状态.角度 + "° 🔄", "info", 1200);
    }
    function 切换镜像() {
      旋转状态.镜像 = !旋转状态.镜像;
      应用画面旋转();
      显示通知(旋转状态.镜像 ? "已开启左右镜像 🪞" : "已关闭左右镜像", "info", 1200);
    }
    const 转写段选择器 = "transcript-segment-view-model";
    const 转写缓存 = new Map();
    let 转写拉取中ID = null;
    const 等待毫秒 = (ms) => new Promise((解决) => setTimeout(解决, ms));
    function 转写时间转秒(文本) {
      const 部分 = String(文本 || "")
        .trim()
        .split(":")
        .map(Number);
      if (!部分.length || 部分.some((n) => !Number.isFinite(n))) return NaN;
      return 部分.reduce((总, n) => 总 * 60 + n, 0);
    }
    function 收集已渲染转写(收集表) {
      document.querySelectorAll(转写段选择器).forEach((段) => {
        if (段.dataset.ns旧转写 === "1") return;
        const 时间节点 = 段.querySelector(".ytwTranscriptSegmentViewModelTimestamp");
        const 文本节点 = 段.querySelector('[role="text"]');
        const 文本 = (文本节点 ? 文本节点.textContent : "").replace(/\s+/g, " ").trim();
        const 秒 = 转写时间转秒(时间节点 && 时间节点.textContent);
        if (文本 && Number.isFinite(秒))
          收集表.set(时间节点.textContent.trim() + "|" + 文本, {
            t: 秒,
            text: 文本,
          });
      });
    }
    function 找展开的转写面板() {
      const 段 = Array.from(document.querySelectorAll(转写段选择器)).find((节点) => 节点.dataset.ns旧转写 !== "1");
      const 面板 = 段 && 段.closest("ytd-engagement-panel-section-list-renderer");
      return 面板 && 面板.getAttribute("visibility") === "ENGAGEMENT_PANEL_VISIBILITY_EXPANDED" ? 面板 : null;
    }
    function 找转写滚动容器(面板) {
      let 节点 = Array.from(面板.querySelectorAll(转写段选择器)).find((节点) => 节点.dataset.ns旧转写 !== "1");
      while (节点 && 节点 !== 面板) {
        if (/(auto|scroll)/.test(getComputedStyle(节点).overflowY)) return 节点;
        节点 = 节点.parentElement;
      }
      return null;
    }
    async function 拉取原文转写(视频ID) {
      if (!视频ID) return null;
      if (转写缓存.has(视频ID)) return 转写缓存.get(视频ID);
      if (转写拉取中ID === 视频ID) return null;
      转写拉取中ID = 视频ID;
      let 面板 = null,
        原可见性 = "",
        面板本来就开着 = false;
      try {
        document.querySelectorAll(转写段选择器).forEach((段) => {
          段.dataset.ns旧转写 = "1";
        });
        面板 = 找展开的转写面板();
        面板本来就开着 = !!面板;
        if (!面板本来就开着) {
          const 触发按钮 = document.querySelector(
            "ytd-video-description-transcript-section-renderer #primary-button button, ytd-video-description-transcript-section-renderer ytd-button-renderer button"
          );
          if (!触发按钮) return null;
          触发按钮.click();
          for (let i = 0; i < 24 && !(面板 = 找展开的转写面板()); i++) {
            if (提取视频ID() !== 视频ID) return null;
            await 等待毫秒(250);
          }
          if (!面板) {
            转写缓存.set(视频ID, null);
            return null;
          }
          原可见性 = 面板.style.visibility;
          面板.style.visibility = "hidden";
        }
        const 收集表 = new Map();
        let 滚动容器 = null,
          上次数 = -1,
          停增轮数 = 0;
        for (let i = 0; i < 60; i++) {
          if (提取视频ID() !== 视频ID) return null;
          if (!滚动容器) 滚动容器 = 找转写滚动容器(面板);
          if (滚动容器) 滚动容器.scrollTop = 滚动容器.scrollHeight;
          await 等待毫秒(350);
          收集已渲染转写(收集表);
          if (收集表.size === 0) {
            if (i >= 22) break;
            continue;
          }
          停增轮数 = 收集表.size === 上次数 ? 停增轮数 + 1 : 0;
          上次数 = 收集表.size;
          if (停增轮数 >= 6) break;
        }
        const 段落 = Array.from(收集表.values()).sort((甲, 乙) => 甲.t - 乙.t);
        if (转写缓存.size > 12) 转写缓存.delete(转写缓存.keys().next().value);
        转写缓存.set(视频ID, 段落.length ? 段落 : null);
        logInfo("已读取转写文稿:", 视频ID, 段落.length, "条");
        return 转写缓存.get(视频ID);
      } catch (e) {
        logWarn("读取转写文稿失败:", e);
        转写缓存.set(视频ID, null);
        return null;
      } finally {
        if (面板 && !面板本来就开着) {
          面板.style.visibility = 原可见性;
          const 收起按钮 = 面板.querySelector("ytd-engagement-panel-title-header-renderer #visibility-button button");
          if (收起按钮) 收起按钮.click();
        }
        转写拉取中ID = null;
      }
    }
    function 关闭字幕导出菜单(还原焦点) {
      document.querySelectorAll("#movie_player .ns-player-menu").forEach((节点) => 节点.remove());
      if (还原焦点) {
        const 按钮 = document.querySelector("#movie_player .ns-player-sub-export");
        if (按钮) 按钮.focus({ preventScroll: true });
      }
    }
    function 对齐字幕导出菜单() {
      const 菜单 = document.querySelector("#movie_player .ns-player-menu");
      const 按钮 = 菜单 && 菜单.closest("#movie_player").querySelector(".ns-player-sub-export");
      if (!按钮) return;
      菜单.style.right =
        Math.max(4, 菜单.parentElement.getBoundingClientRect().right - 按钮.getBoundingClientRect().right) + "px";
    }
    function 切换字幕导出菜单(事件) {
      const 播放器 = document.querySelector("#movie_player");
      if (!播放器) return;
      if (播放器.querySelector(".ns-player-menu")) {
        关闭字幕导出菜单(true);
        return;
      }
      隐藏播放器提示();
      const 菜单 = document.createElement("div");
      菜单.className = "ytp-popup ytp-settings-menu ns-player-menu";
      菜单.setAttribute("data-layer", "6");
      const 面板 = document.createElement("div");
      面板.className = "ytp-panel";
      const 列表 = document.createElement("div");
      列表.className = "ytp-panel-menu";
      列表.setAttribute("role", "menu");
      const 加项 = (文案, 说明, 图标, 处理) => {
        const 项 = document.createElement("div");
        项.className = "ytp-menuitem";
        项.setAttribute("role", "menuitem");
        项.setAttribute("tabindex", "0");
        const 图标栏 = document.createElement("div");
        图标栏.className = "ytp-menuitem-icon";
        图标栏.appendChild(创建线形图标(图标));
        const 文字 = document.createElement("div");
        文字.className = "ytp-menuitem-label";
        文字.textContent = 文案;
        const 内容 = document.createElement("div");
        内容.className = "ytp-menuitem-content";
        内容.textContent = 说明;
        项.appendChild(图标栏);
        项.appendChild(文字);
        项.appendChild(内容);
        项.addEventListener("pointerenter", () => {
          if (document.activeElement !== 项) 项.focus({ preventScroll: true });
        });
        项.addEventListener("click", (e) => {
          e.stopPropagation();
          关闭字幕导出菜单(true);
          处理();
        });
        项.addEventListener("contextmenu", (e) => e.preventDefault());
        列表.appendChild(项);
      };
      加项("导出 SRT 字幕", "原文", 播放器按钮图标.字幕, () => 导出字幕("srt"));
      加项("导出纯文本", "原文", 播放器按钮图标.纯文本, () => 导出字幕("txt"));
      面板.appendChild(列表);
      菜单.appendChild(面板);
      播放器.appendChild(菜单);
      const 面板尺寸 = 面板.getBoundingClientRect();
      菜单.style.width = Math.ceil(面板尺寸.width) + "px";
      菜单.style.height = Math.ceil(面板尺寸.height) + "px";
      对齐字幕导出菜单();
      菜单.addEventListener("keydown", (e) => {
        e.stopPropagation();
        const 项列表 = Array.from(列表.children);
        if (e.key === "Escape") {
          e.preventDefault();
          关闭字幕导出菜单(true);
          return;
        }
        if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
        e.preventDefault();
        项列表[
          (项列表.indexOf(document.activeElement) + (e.key === "ArrowDown" ? 1 : 项列表.length - 1)) % 项列表.length
        ].focus({ preventScroll: true });
      });
      if (事件 && 事件.detail === 0) 列表.firstElementChild.focus({ preventScroll: true });
    }
    function 格式化SRT时间(秒) {
      const 毫秒 = Math.max(0, Math.round(秒 * 1e3));
      const 补零 = (n, 宽) => String(n).padStart(宽, "0");
      return (
        补零(Math.floor(毫秒 / 36e5), 2) +
        ":" +
        补零(Math.floor((毫秒 % 36e5) / 6e4), 2) +
        ":" +
        补零(Math.floor((毫秒 % 6e4) / 1e3), 2) +
        "," +
        补零(毫秒 % 1e3, 3)
      );
    }
    function 转写转SRT(段落) {
      return 段落
        .map((条, 序) => {
          const 止 = Math.min(序 + 1 < 段落.length ? 段落[序 + 1].t : 条.t + 7, 条.t + 7);
          return 序 + 1 + "\n" + 格式化SRT时间(条.t) + " --> " + 格式化SRT时间(止) + "\n" + 条.text + "\n";
        })
        .join("\n");
    }
    async function 导出字幕(格式) {
      const 视频ID = 提取视频ID();
      if (!视频ID) {
        显示通知("请先打开一个视频", "warning", 2e3);
        return;
      }
      显示通知("正在读取字幕…", "info", 2e3);
      const 段落 = await 拉取原文转写(视频ID);
      if (!段落 || !段落.length) {
        显示通知("该视频没有可导出的字幕", "warning", 2500);
        return;
      }
      下载文本文件(
        格式 === "txt" ? 段落.map((条) => 条.text).join("\n") : 转写转SRT(段落),
        `${取视频标题()}.${格式}`,
        格式 === "txt" ? "text/plain;charset=UTF-8" : "application/x-subrip;charset=UTF-8"
      );
      显示通知(`已导出字幕（${段落.length} 条）`, "success", 2500);
    }
    const 进度存档键 = "nextshield_adb_progress_v1";
    const 进度状态 = {
      视频ID: null,
      已决: false,
      决出时间: 0,
      上次写入: 0,
      目标: 0,
      定时器: null,
      用户已拖动: false,
    };
    function 是否已登录() {
      try {
        return !!(window.ytcfg && typeof window.ytcfg.get === "function" && window.ytcfg.get("LOGGED_IN"));
      } catch (e) {
        return false;
      }
    }
    function 读取进度存档() {
      try {
        const 存档 = JSON.parse(localStorage.getItem(进度存档键) || "{}");
        return 存档 && typeof 存档 === "object" ? 存档 : {};
      } catch (e) {
        return {};
      }
    }
    function 写入进度(视频ID, 当前, 时长) {
      let 存档 = 读取进度存档();
      delete 存档[视频ID];
      if (当前 <= 时长 * 0.95)
        存档[视频ID] = {
          t: Math.floor(当前),
          at: Date.now(),
        };
      const 条目 = Object.entries(存档)
        .filter(([, 记录]) => 记录 && typeof 记录.at === "number" && Date.now() - 记录.at < 2592e6)
        .sort((甲, 乙) => 甲[1].at - 乙[1].at);
      const 保留 = {};
      条目.slice(-200).forEach(([键, 记录]) => {
        保留[键] = 记录;
      });
      try {
        localStorage.setItem(进度存档键, JSON.stringify(保留));
      } catch (e) {}
    }
    function 清理进度恢复定时器() {
      if (进度状态.定时器) {
        clearTimeout(进度状态.定时器);
        进度状态.定时器 = null;
      }
    }
    const 续播复查时刻 = [800, 2800, 6800];
    function 续播复查(播放器API, 序号) {
      if (序号 >= 续播复查时刻.length) return;
      const 上次时刻 = 序号 > 0 ? 续播复查时刻[序号 - 1] : 0;
      进度状态.定时器 = setTimeout(() => {
        进度状态.定时器 = null;
        if (进度状态.用户已拖动 || 提取视频ID() !== 进度状态.视频ID) return;
        let 当前 = NaN;
        try {
          当前 = 播放器API.getCurrentTime();
        } catch (e) {
          return;
        }
        if (Number.isFinite(当前) && 当前 < 进度状态.目标 - 5) {
          try {
            播放器API.seekTo(进度状态.目标, true);
          } catch (e) {
            return;
          }
          logInfo("进度记忆：位置被复位，已补跳（第 " + (序号 + 1) + " 次复查）");
        }
        续播复查(播放器API, 序号 + 1);
      }, 续播复查时刻[序号] - 上次时刻);
    }
    function 尝试续播(播放器API, 视频ID) {
      清理进度恢复定时器();
      if (是否已登录()) return;
      const 参数 = new URLSearchParams(location.search);
      if (参数.has("t") || 参数.has("start") || 参数.has("time_continue")) return;
      const 记录 = 读取进度存档()[视频ID];
      if (!记录 || typeof 记录.t !== "number" || 记录.t < 10) return;
      进度状态.目标 = 记录.t;
      进度状态.用户已拖动 = false;
      try {
        播放器API.seekTo(进度状态.目标, true);
      } catch (e) {
        return;
      }
      续播复查(播放器API, 0);
      显示通知(`已续播至 ${格式化时间(记录.t)} ⏮️`, "info", 2e3);
      logInfo("进度记忆：已续播至", 记录.t);
    }
    function 保存播放进度() {
      if (!选项.进度记忆) return;
      const 视频ID = 提取视频ID();
      if (!视频ID) {
        进度状态.视频ID = null;
        return;
      }
      if (是否Shorts()) return;
      const 播放器 = document.querySelector("#movie_player") || document.querySelector(".html5-video-player");
      const 播放器API = 获取播放器API(播放器);
      if (
        !播放器API ||
        typeof 播放器API.getVideoData !== "function" ||
        typeof 播放器API.getCurrentTime !== "function" ||
        typeof 播放器API.getDuration !== "function"
      )
        return;
      let 数据 = null;
      try {
        数据 = 播放器API.getVideoData();
      } catch (e) {
        return;
      }
      if (!数据 || 数据.video_id !== 视频ID) return;
      if (数据.isLive || 数据.isLiveContent || 是否已登录()) return;
      if (播放器处于广告状态(播放器)) return;
      const 时长 = 播放器API.getDuration();
      if (!(时长 > 0)) return;
      if (进度状态.视频ID !== 视频ID) {
        进度状态.视频ID = 视频ID;
        进度状态.已决 = false;
        进度状态.用户已拖动 = false;
      }
      const 现在 = Date.now();
      if (!进度状态.已决) {
        进度状态.已决 = true;
        进度状态.决出时间 = 现在;
        进度状态.上次写入 = 现在;
        尝试续播(播放器API, 视频ID);
        return;
      }
      const 视频 = 播放器.querySelector("video");
      if (!视频 || 视频.paused || 视频.ended) return;
      if (现在 - 进度状态.上次写入 < 5e3) return;
      const 当前 = 播放器API.getCurrentTime();
      if (!Number.isFinite(当前)) return;
      if (当前 < 10 && 现在 - 进度状态.决出时间 < 3e3) return;
      进度状态.上次写入 = 现在;
      写入进度(视频ID, 当前, 时长);
    }
    function 安装进度拖动监听() {
      const 标记 = () => {
        进度状态.用户已拖动 = true;
      };
      document.addEventListener(
        "pointerdown",
        (e) => {
          if (e.isTrusted && e.target.closest && e.target.closest(".ytp-progress-bar-container")) 标记();
        },
        true
      );
      document.addEventListener(
        "keydown",
        (e) => {
          if (e.isTrusted && /^(ArrowLeft|ArrowRight|Home|End|Digit\d|Numpad\d|KeyJ|KeyL)$/.test(e.code)) 标记();
        },
        true
      );
    }
    const 双语字幕状态 = {
      视频ID: null,
      事件列表: null,
      视频: null,
      覆盖层: null,
      _onTime: null,
    };
    function 清理双语字幕() {
      if (双语字幕状态.覆盖层) 双语字幕状态.覆盖层.remove();
      if (双语字幕状态.视频 && 双语字幕状态._onTime)
        双语字幕状态.视频.removeEventListener("timeupdate", 双语字幕状态._onTime);
      双语字幕状态.视频ID = null;
      双语字幕状态.事件列表 = null;
      双语字幕状态.视频 = null;
      双语字幕状态.覆盖层 = null;
      双语字幕状态._onTime = null;
    }
    function 更新双语字幕覆盖() {
      const 覆盖层 = 双语字幕状态.覆盖层;
      const 列表 = 双语字幕状态.事件列表;
      if (!覆盖层 || !列表 || !双语字幕状态.视频) return;
      const 当前 = 双语字幕状态.视频.currentTime || 0;
      let 文本 = "";
      for (const 条 of 列表) {
        if (条.起 > 当前) break;
        if (当前 < 条.止) {
          文本 = 条.text;
          break;
        }
      }
      if (覆盖层.dataset.文本 !== 文本) {
        覆盖层.dataset.文本 = 文本;
        覆盖层.textContent = 文本;
        覆盖层.style.display = 文本 ? "block" : "none";
      }
    }
    async function 处理双语字幕() {
      if (!选项.双语字幕) {
        if (双语字幕状态.视频ID) 清理双语字幕();
        return;
      }
      const 视频ID = 提取视频ID();
      if (!视频ID || 双语字幕状态.视频ID === 视频ID) return;
      const 播放器 = document.querySelector("#movie_player") || document.querySelector(".html5-video-player");
      if (!播放器 || !获取播放器API(播放器)) return;
      if (!document.querySelector("ytd-watch-flexy[has-metadata]")) return;
      双语字幕状态.视频ID = 视频ID;
      try {
        const 转写 = await 拉取原文转写(视频ID);
        if (提取视频ID() !== 视频ID) return;
        if (!转写 || !转写.length) {
          logInfo("双语字幕：该视频没有可用的转写文稿");
          return;
        }
        const 事件列表 = 转写.map((条, 序) => ({
          起: 条.t - 0.5,
          止: Math.min(序 + 1 < 转写.length ? 转写[序 + 1].t : 条.t + 7, 条.t + 7),
          text: 条.text,
        }));
        const 视频 = 播放器.querySelector("video.html5-main-video") || 播放器.querySelector("video");
        if (!视频 || !播放器.isConnected) return;
        双语字幕状态.事件列表 = 事件列表;
        双语字幕状态.视频 = 视频;
        let 覆盖层 = 播放器.querySelector("[data-ns-dual-sub]");
        if (!覆盖层) {
          覆盖层 = document.createElement("div");
          覆盖层.setAttribute("data-ns-dual-sub", "");
          覆盖层.style.cssText =
            "position:absolute;bottom:70px;left:50%;transform:translateX(-50%);background:rgba(8,8,8,.72);color:#fff;padding:4px 12px;border-radius:6px;font-size:17px;line-height:1.4;max-width:80%;text-align:center;pointer-events:none;z-index:59;display:none;white-space:pre-wrap;";
          播放器.appendChild(覆盖层);
        }
        双语字幕状态.覆盖层 = 覆盖层;
        双语字幕状态._onTime = 更新双语字幕覆盖;
        视频.addEventListener("timeupdate", 更新双语字幕覆盖);
        logOk("双语字幕：原文叠加层已启用（" + 事件列表.length + " 条转写）");
      } catch (e) {
        logWarn("双语字幕处理失败:", e);
      }
    }
    let 音量滚轮已安装 = false;
    function 安装音量滚轮() {
      if (音量滚轮已安装) return;
      音量滚轮已安装 = true;
      document.addEventListener(
        "wheel",
        (e) => {
          if (!选项.音量滚轮微调) return;
          const 播放器 = e.target.closest && e.target.closest("#movie_player");
          if (!播放器) return;
          if (e.target.closest(".ytp-chrome-bottom, .ytp-popup, .ytp-settings-menu, .ytp-menuitem")) return;
          const 播放器API = 获取播放器API(播放器);
          if (!播放器API || e.deltaY === 0) return;
          e.preventDefault();
          e.stopPropagation();
          const 步长 = e.shiftKey ? 5 : 2;
          const 当前 = 播放器API.getVolume();
          const 目标 = Math.min(100, Math.max(0, Math.round(当前 + (e.deltaY < 0 ? 步长 : -步长))));
          if (目标 !== 当前) 播放器API.setVolume(目标);
        },
        {
          passive: false,
          capture: true,
        }
      );
    }
    function 应用网格密度() {
      const 设置值 = Number(选项.首页网格列数) || 0;
      document.querySelectorAll("ytd-rich-grid-renderer").forEach((网格) => {
        let 列数 = 设置值;
        if (列数 === -1) {
          const 宽 = 网格.clientWidth || document.documentElement.clientWidth;
          列数 = Math.max(1, Math.min(12, Math.round((宽 - 40) / 350)));
        }
        if (列数 > 0) 网格.style.setProperty("--ytd-rich-grid-items-per-row", String(列数));
        else 网格.style.removeProperty("--ytd-rich-grid-items-per-row");
      });
    }
    let 评论处理视频ID = null;
    let 评论展开计数 = 0;
    let 评论翻译计数 = 0;
    let 评论排序已设 = false;
    function 在视口内(元素) {
      const 矩形 = 元素.getBoundingClientRect();
      return 矩形.top >= 0 && 矩形.top <= window.innerHeight && 矩形.width > 0;
    }
    function 处理评论区() {
      if (!选项.评论自动展开 && !选项.评论自动翻译 && !选项.评论按最新排序) return;
      if (是否Shorts()) return;
      const 视频ID = 提取视频ID();
      if (!视频ID) return;
      if (评论处理视频ID !== 视频ID) {
        评论处理视频ID = 视频ID;
        评论展开计数 = 0;
        评论翻译计数 = 0;
        评论排序已设 = false;
      }
      if (选项.评论自动展开 && 评论展开计数 < 40) {
        let 本轮 = 0;
        document.querySelectorAll("#more-replies, #show-more-replies").forEach((按钮) => {
          if (本轮 >= 3 || 评论展开计数 >= 40 || 按钮.dataset.已展开 === "1") return;
          if (!在视口内(按钮)) return;
          按钮.click();
          按钮.dataset.已展开 = "1";
          本轮++;
          评论展开计数++;
        });
      }
      if (选项.评论自动翻译 && 评论翻译计数 < 30) {
        let 本轮 = 0;
        document.querySelectorAll("ytd-comment-view-model button, ytd-comment-renderer button").forEach((按钮) => {
          if (本轮 >= 5 || 评论翻译计数 >= 30 || 按钮.dataset.已翻译 === "1") return;
          if (!/^翻译$|^Translate$/i.test((按钮.textContent || "").trim())) return;
          if (!在视口内(按钮)) return;
          按钮.click();
          按钮.dataset.已翻译 = "1";
          本轮++;
          评论翻译计数++;
        });
      }
      if (选项.评论按最新排序 && !评论排序已设) {
        const 排序按钮 = document.querySelector("#sort-menu button") || document.querySelector("#sort-menu");
        if (排序按钮) {
          评论排序已设 = true;
          排序按钮.click();
          setTimeout(() => {
            const 项 = Array.from(
              document.querySelectorAll(
                "ytd-popup-container tp-yt-paper-item, ytd-popup-container ytd-menu-service-item-renderer"
              )
            ).find((项) => /最新|Newest/i.test(项.textContent || ""));
            if (项) {
              项.click();
              logOk("评论排序已切到「最新」");
            }
          }, 400);
        }
      }
    }
    function 安装切后台画中画() {
      if (画中画监听已安装) return;
      画中画监听已安装 = true;
      const 取主视频 = () => document.querySelector("#movie_player video") || document.querySelector("video");
      document.addEventListener("visibilitychange", () => {
        if (!选项.切后台画中画) return;
        if (!document.pictureInPictureEnabled || !取主视频 || !取主视频()) return;
        const 视频 = 取主视频();
        if (document.hidden) {
          if (!视频.paused && !document.pictureInPictureElement)
            视频.requestPictureInPicture().catch((e) => logInfo("画中画请求失败:", e.message));
        } else if (document.pictureInPictureElement) document.exitPictureInPicture().catch(() => {});
      });
    }
    let 登录提示冷却至 = 0;
    function 处理登录提示() {
      if (!选项.关闭登录提示) return;
      if (Date.now() < 登录提示冷却至) return;
      let 已关 = 0;
      document.querySelectorAll("yt-upsell-dialog-renderer").forEach((内容) => {
        const 关闭按钮 = 找弹窗关闭按钮(内容.closest("tp-yt-paper-dialog") || 内容.parentElement || 内容);
        if (!关闭按钮) return;
        关闭按钮.click();
        已关++;
      });
      if (已关) {
        登录提示冷却至 = Date.now() + 1500;
        logOk("已关闭登录引导弹窗");
      }
    }
    function 导出设置() {
      try {
        const 数据 = JSON.stringify(
          {
            版本: 脚本版本号,
            导出时间: new Date().toISOString(),
            选项,
            统计,
            面板位置: 加载面板位置(),
          },
          null,
          2
        );
        const 下载链接 = document.createElement("a");
        下载链接.href = URL.createObjectURL(new Blob([数据], { type: "application/json" }));
        下载链接.download = "YouTube优化大师-设置-" + 今日日期字符串() + ".json";
        下载链接.click();
        setTimeout(() => URL.revokeObjectURL(下载链接.href), 1e3);
        显示通知("设置已导出 💾", "success");
      } catch (e) {
        logError("导出设置失败:", e);
        显示通知("导出失败，详见控制台 ⚠️", "warning");
      }
    }
    function 导入设置(文件) {
      const 读取器 = new FileReader();
      读取器.onload = () => {
        try {
          const 存档 = JSON.parse(读取器.result);
          if (!存档 || typeof 存档 !== "object" || !存档.选项) throw new Error("文件格式不正确");
          localStorage.setItem(设置键, JSON.stringify(存档.选项));
          if (存档.统计 && typeof 存档.统计 === "object") localStorage.setItem(存档键, JSON.stringify(存档.统计));
          if (存档.面板位置 && Number.isFinite(存档.面板位置.left)) 保存面板位置(存档.面板位置.left, 存档.面板位置.top);
          显示通知("设置已导入，即将刷新页面 🔄", "success", 1800);
          setTimeout(() => location.reload(), 1200);
        } catch (e) {
          显示通知("导入失败：" + e.message, "warning");
          logWarn("导入设置失败:", e);
        }
      };
      读取器.readAsText(文件);
    }
    function 比较版本号(a, b) {
      const 甲 = String(a)
        .split(".")
        .map((n) => parseInt(n, 10) || 0);
      const 乙 = String(b)
        .split(".")
        .map((n) => parseInt(n, 10) || 0);
      for (let i = 0; i < Math.max(甲.length, 乙.length); i++) {
        const 差 = (甲[i] || 0) - (乙[i] || 0);
        if (差 !== 0) return 差;
      }
      return 0;
    }
    function 检查更新() {
      fetch("https://raw.wlisboy.qzz.io/js/YouTube_Master.js", { method: "GET" })
        .then((响应) => (响应.ok ? 响应.text() : Promise.reject(new Error("HTTP " + 响应.status))))
        .then((文本) => {
          const 匹配 = 文本.match(/@version\s+([\d.]+)/);
          if (!匹配) return;
          if (比较版本号(匹配[1], 脚本版本号) > 0) {
            显示通知(`发现新版本 v${匹配[1]}，展开面板点击「版本」可更新 🔄`, "info", 5e3);
            const 版本节点 = document.querySelector(".ns-version");
            if (版本节点) {
              版本节点.textContent = "可更新 " + 匹配[1];
              版本节点.dataset.update = "1";
            }
          }
        })
        .catch((e) => logInfo("更新检查失败（不影响使用）:", e.message));
    }
    function 移除广告横幅() {
      if (!选项.广告横幅移除) return;
      const 选择器列表 = [
        "#masthead-ad",
        ".ytp-ad-overlay-container",
        ".ytp-ad-image-overlay",
        "yt-mealbar-promo-renderer",
        ".ytp-featured-product",
        "ytd-merch-shelf-renderer",
        "ytd-in-feed-ad-layout-renderer",
        "ytd-promoted-sparkles-web-renderer",
        "ytd-banner-promo-renderer",
        "ytd-statement-banner-renderer",
        "ytd-video-masthead-ad-v3-renderer",
        "ytd-display-ad-renderer",
        "ytd-promoted-video-renderer",
        "ytd-compact-promoted-video-renderer",
        "ytm-companion-ad-renderer",
      ];
      let 移除数量 = 0;
      选择器列表.forEach((选择器) => {
        document.querySelectorAll(选择器).forEach((元素) => {
          (元素.closest("ytd-rich-item-renderer, ytd-rich-section-renderer") || 元素).remove();
          移除数量++;
        });
      });
      if (移除数量 > 0) {
        记录拦截("广告横幅移除", 移除数量);
        显示通知(`已移除 ${移除数量} 个广告横幅`, "ad-blocked");
      }
    }
    function 扫描赞助面板() {
      if (!选项.广告横幅移除) return;
      let 移除数量 = 0;
      document.querySelectorAll("ytd-engagement-panel-section-list-renderer").forEach((面板) => {
        if ((面板.getAttribute("target-id") || "").includes("comment")) return;
        if (
          面板.querySelector(
            "ytd-comments, ytd-comments-header-renderer, ytd-comment-thread-renderer, ytd-comment-renderer, ytd-shorts-comment-thread-renderer"
          )
        )
          return;
        if (
          !!!面板.querySelector(
            "ytd-ads-engagement-panel-content-renderer, ytd-ad-slot-renderer, ytd-compact-promoted-video-renderer, ytd-promoted-sparkles-web-renderer"
          )
        ) {
          if (
            !Array.from(面板.querySelectorAll("ytd-badge-supported-renderer, badge-shape, .yt-badge-shape")).some(
              (节点) => /^\s*(赞助|贊助|广告|廣告|sponsored|ad|promoted)\s*$/i.test(节点.textContent || "")
            )
          )
            return;
        }
        面板.remove();
        移除数量++;
      });
      if (移除数量 > 0) {
        记录拦截("广告横幅移除", 移除数量);
        显示通知(`已移除 ${移除数量} 个广告面板`, "ad-blocked");
      }
    }
    let _自动恢复最后播放状态 = false;
    function 保持视频自动播放() {
      if (!选项.自动恢复播放) return;
      const 视频 = document.querySelector("video");
      if (!视频) return;
      if (
        !播放器处于广告状态(document.querySelector("#movie_player") || document.querySelector(".html5-video-player")) &&
        !视频.paused
      )
        _自动恢复最后播放状态 = true;
      if (视频.dataset.已设置自动续播) return;
      视频.dataset.已设置自动续播 = "true";
      视频.addEventListener("pause", () => {
        if (!选项.自动恢复播放) return;
        if (
          !播放器处于广告状态(document.querySelector("#movie_player") || document.querySelector(".html5-video-player"))
        )
          return;
        if (!_自动恢复最后播放状态) return;
        视频
          .play()
          .then(() => {
            记录拦截("自动恢复播放");
          })
          .catch((错误) => {
            logWarn("无法自动播放:", 错误);
          });
      });
    }
    function 页面导航重置() {
      重置画质状态();
      已绑定播放器 = null;
      恢复音量();
      同步广告过滤状态();
      正片进度快照 = 0;
      秒跳已处理 = false;
      秒跳点击次数 = 0;
      秒跳上次流时长 = 0;
      秒跳冷却至 = 0;
      秒跳待确认时间 = 0;
      上轮在广告中 = false;
      广告会话开始时间 = 0;
      广告会话已起播 = false;
      检测弹窗冷却至 = 0;
      年龄弹窗最近出现 = 0;
      年龄卡住计数 = 0;
      已配音通知视频ID = null;
      中字幕处理视频ID = null;
      清理双语字幕();
      默认倍速已应用视频ID = null;
      自动连播状态.视频ID = null;
      检测弹窗重载次数 = 0;
      秒跳重载次数 = 0;
      const 嵌入兜底 = document.getElementById("ns-embed-fallback");
      if (嵌入兜底) 嵌入兜底.remove();
      关闭字幕导出菜单();
      隐藏播放器提示();
      旋转状态.角度 = 0;
      旋转状态.镜像 = false;
      应用画面旋转();
      预告片用户点播 = false;
      直播聊天状态.视频ID = null;
      清理进度恢复定时器();
      处理Shorts跳转();
      重置赞助状态();
      倒赞导航重置();
    }
    let 已初始化 = false;
    function 初始化() {
      if (已初始化) return;
      已初始化 = true;
      try {
        加载选项();
        加载统计();
        应用增强样式();
        同步广告过滤状态();
        if (!创建统计面板()) logWarn("面板暂未创建：body 尚未就绪，将由 MutationObserver / 兜底定时器重建");
        setTimeout(() => 显示通知("广告拦截已启用 🛡️", "success", 2500), 800);
        setTimeout(处理预测倒赞, 1200);
        try {
          if (浅色媒体查询) {
            if (typeof 浅色媒体查询.addEventListener === "function")
              浅色媒体查询.addEventListener("change", 应用界面主题);
            else if (typeof 浅色媒体查询.addListener === "function") 浅色媒体查询.addListener(应用界面主题);
          }
        } catch (e) {}
        安装长按倍速();
        安装音量滚轮();
        安装新标签页打开();
        安装切后台画中画();
        应用付费推广设置();
        应用悬停预览设置();
        应用片尾推荐卡设置();
        应用Shorts隐藏设置();
        安装频道预告片监听();
        安装直播聊天监听();
        安装进度拖动监听();
        document.addEventListener(
          "pointerdown",
          (e) => {
            if (e.target.closest && (e.target.closest(".ns-player-menu") || e.target.closest(".ns-player-sub-export")))
              return;
            if (!document.querySelector("#movie_player .ns-player-menu")) return;
            关闭字幕导出菜单();
            document.addEventListener(
              "click",
              (e) => {
                e.stopPropagation();
                e.preventDefault();
              },
              {
                capture: true,
                once: true,
              }
            );
          },
          true
        );
        document.addEventListener(
          "click",
          (e) => {
            if (e.isTrusted && e.target.closest && e.target.closest(".ytp-panel-menu, .ytp-settings-menu"))
              画质用户接管 = true;
          },
          true
        );
        let 网格防抖定时器;
        window.addEventListener("resize", () => {
          对齐字幕导出菜单();
          clearTimeout(网格防抖定时器);
          网格防抖定时器 = setTimeout(应用网格密度, 200);
        });
        setTimeout(检查更新, 8e3);
        setInterval(检查更新, 18e5);
        window.addEventListener("yt-navigate-finish", 页面导航重置);
        window.addEventListener("yt-navigate-finish", 绑定播放器广告观察器);
        window.addEventListener("yt-page-data-updated", 绑定播放器广告观察器);
        window.addEventListener("yt-player-updated", 防止自动配音, true);
        let 防抖计时器;
        new MutationObserver(() => {
          clearTimeout(防抖计时器);
          防抖计时器 = setTimeout(
            () => {
              创建统计面板();
              绑定播放器广告观察器();
              绕过年龄限制();
              处理检测弹窗();
              处理暂停确认();
              处理登录提示();
              处理视频广告();
              移除广告横幅();
              扫描赞助面板();
              扫描统计信息面板();
              保持视频自动播放();
              提升视频画质();
            },
            50 + Math.floor(Math.random() * 50)
          );
        }).observe(document.body, {
          childList: true,
          subtree: true,
        });
        logOk("MutationObserver 已挂载");
        function 安全执行(任务名, 任务) {
          try {
            const 结果 = 任务();
            if (结果 && typeof 结果.catch === "function")
              结果.catch((e) => logWarn("周期任务「" + 任务名 + "」异步异常:", e));
          } catch (e) {
            logWarn("周期任务「" + 任务名 + "」执行异常（已跳过本轮）:", e);
          }
        }
        function 抖动间隔(基准, 范围) {
          return 基准 + Math.floor(Math.random() * 范围 * 2) - 范围;
        }
        (function 启动抖动定时器() {
          function 主循环() {
            安全执行("绑定播放器观察器", 绑定播放器广告观察器);
            安全执行("处理视频广告", 处理视频广告);
            安全执行("移除广告横幅", 移除广告横幅);
            安全执行("绕过年龄限制", 绕过年龄限制);
            安全执行("处理检测弹窗", 处理检测弹窗);
            安全执行("处理暂停确认", 处理暂停确认);
            安全执行("处理赞助片段", 处理赞助片段);
            安全执行("应用默认倍速", 应用默认倍速);
            安全执行("处理Shorts跳转", 处理Shorts跳转);
            安全执行("关闭自动连播", 关闭自动连播);
            安全执行("处理自动剧场", 处理自动剧场);
            安全执行("处理隐藏直播聊天", 处理隐藏直播聊天);
            安全执行("保存播放进度", 保存播放进度);
            原生setTimeout(主循环, 抖动间隔(500, 100));
          }
          原生setTimeout(主循环, 抖动间隔(500, 100));
        })();
        (function 启动低频循环() {
          function 低频循环() {
            安全执行("防止自动配音", 防止自动配音);
            安全执行("处理中文字幕", 处理中文字幕);
            安全执行("处理双语字幕", 处理双语字幕);
            安全执行("应用网格密度", 应用网格密度);
            安全执行("提升视频画质", 提升视频画质);
            安全执行("注入播放器按钮", 注入播放器按钮);
            安全执行("处理频道预告片", 处理频道预告片);
            安全执行("按需重算画面旋转", 按需重算画面旋转);
            安全执行("更新双语字幕覆盖", 更新双语字幕覆盖);
            安全执行("处理评论区", 处理评论区);
            安全执行("处理预测倒赞", 处理预测倒赞);
            安全执行("扫描赞助面板", 扫描赞助面板);
            安全执行("扫描统计信息面板", 扫描统计信息面板);
            安全执行("处理绝对日期", 处理绝对日期);
            原生setTimeout(低频循环, 抖动间隔(2e3, 300));
          }
          原生setTimeout(低频循环, 抖动间隔(1500, 300));
        })();
        (function 启动面板抖动定时器() {
          function 面板循环() {
            创建统计面板();
            原生setTimeout(面板循环, 3e3 + Math.floor(Math.random() * 1e3));
          }
          原生setTimeout(面板循环, 3e3 + Math.floor(Math.random() * 500));
        })();
        logOk("✅ 初始化完成，开始监控");
      } catch (e) {
        logError("初始化失败:", e);
      }
    }
    function 等待并启动() {
      if (document.body) {
        logInfo("body 已就绪，立即初始化");
        初始化();
        return;
      }
      logInfo("body 尚未就绪，开始轮询等待...");
      const 开始时间 = Date.now();
      const 轮询 = setInterval(() => {
        if (document.body) {
          clearInterval(轮询);
          logOk(`body 就绪（等待了 ${Date.now() - 开始时间}ms），开始初始化`);
          初始化();
        } else if (Date.now() - 开始时间 > 1e4) {
          clearInterval(轮询);
          logError("等待 body 超时（10 秒），脚本可能无法正常工作");
        }
      }, 100);
    }
    等待并启动();
  })();
})();
