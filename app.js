// 婚礼信息。日期按访问者设备的当地时区计算。
const wedding = {
  groom: "庄凯巍",
  bride: "李彩燕",
  start: "2027-01-11 12:00:00", // YYYY-MM-DD HH:mm:ss
  venue: "平和县五寨乡",
  address: "平和县五寨乡优美中溪282号",
  welcome: "倒数每一天，期待与你共赴这场约定",
  mapUrl: "", // 可填地图分享链接，留空时用高德搜索地址
  blessing: "我们结婚啦！"
};

const find = selector => document.querySelector(selector);
for (const key of ["groom", "bride", "venue", "address", "welcome"]) {
  find("#" + key).textContent = wedding[key];
}
document.title = wedding.groom + " & " + wedding.bride + " · 婚礼倒计时";
find("#map").href = wedding.mapUrl ||
  "https://uri.amap.com/search?keyword=" + encodeURIComponent(wedding.address);

function startCountdown() {
  const timer = find("#timer");
  const digits = timer.querySelectorAll("b");
  const message = find("#message");
  const parts = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2})$/.exec(wedding.start);
  const [y,m,d,h,min,s] = parts ? parts.slice(1).map(Number) : [];
  const target = new Date(y,m-1,d,h,min,s);
  if (target.getFullYear() !== y || target.getMonth() !== m-1 || target.getDate() !== d ||
      target.getHours() !== h || target.getMinutes() !== min || target.getSeconds() !== s) {
    timer.hidden = find("#when").hidden = true;
    message.textContent = "请检查婚礼时间设置";
    return;
  }
  find("#date").textContent = y + "年" + m + "月" + d + "日";
  find("#weekday").textContent = "星期" + "日一二三四五六"[target.getDay()];
  find("time").textContent = wedding.start.slice(11, s ? 19 : 16);
  find("time").dateTime = wedding.start.replace(" ", "T");
  let timeout;
  function tick() {
    clearTimeout(timeout);
    const ms = target - Date.now();
    if (ms <= 0) {
      timer.hidden = true;
      message.textContent = wedding.blessing;
      return;
    }
    timer.hidden = false;
    message.textContent = "";
    const total = Math.ceil(ms / 1000);
    const values = [Math.floor(total / 86400), Math.floor(total / 3600) % 24,
                    Math.floor(total / 60) % 60, total % 60];
    digits.forEach((el,i) => el.textContent = String(values[i]).padStart(2,"0"));
    timeout = setTimeout(tick, ms % 1000 || 1000);
  }
  tick();
  document.addEventListener("visibilitychange", tick);
  window.addEventListener("pageshow", tick);
}
startCountdown();

let toastTimeout;
find("#copy").onclick = async () => {
  let result = "已复制";
  try {
    await navigator.clipboard.writeText(wedding.address);
  } catch {
    const range = document.createRange();
    range.selectNodeContents(find("#address"));
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    try {
      if (!document.execCommand("copy")) throw new Error();
      selection.removeAllRanges();
    } catch {
      result = "请长按地址复制";
    }
  }
  clearTimeout(toastTimeout);
  find("#toast").textContent = result;
  toastTimeout = setTimeout(() => find("#toast").textContent = "", 2000);
};

function showGuide() {
  if (navigator.standalone || matchMedia("(display-mode: standalone)").matches) return;
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  if (/MicroMessenger/i.test(ua)) {
    find("#guide").textContent = "点击右上角「···」，选择「在默认浏览器中打开」后即可保存到桌面。";
  } else if (ios && /Version\/.*Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua)) {
    find("#guide").textContent = "点击底部分享按钮 → 添加到主屏幕，随时查看倒计时。";
  } else return;
  find("aside").hidden = false;
  find("aside button").onclick = () => find("aside").hidden = true;
}
showGuide();

// 在用户点击时解锁音频。用 Web Audio 控制音量，暂停时保留播放位置。
const music = find("#music");
let context, volume, track, pauseTimer;
function musicState(playing) {
  music.setAttribute("aria-pressed", String(playing));
  music.title = (playing ? "暂停" : "播放") + "《一月之约》";
  music.setAttribute("aria-label", music.title);
}

music.onclick = async () => {
  clearTimeout(pauseTimer);
  if (music.getAttribute("aria-pressed") === "true" && context.state === "running") {
    musicState(false);
    volume.gain.setTargetAtTime(0, context.currentTime, 0.1);
    pauseTimer = setTimeout(() => context.suspend(), 550);
    return;
  }
  music.disabled = true;
  music.setAttribute("aria-busy","true");
  try {
    if (!context) {
      context = new (window.AudioContext || window.webkitAudioContext)();
      volume = context.createGain();
      volume.gain.value = 0;
      volume.connect(context.destination);
      context.onstatechange = () => {
        if (context.state !== "running") musicState(false);
      };
    }
    await context.resume();
    if (!track) {
      const response = await fetch("./assets/january.mp3?release=v5");
      if (!response.ok) throw new Error("音频加载失败");
      const buffer = await context.decodeAudioData(await response.arrayBuffer());
      track = context.createBufferSource();
      track.buffer = buffer;
      track.loop = true;
      track.connect(volume);
      track.start();
    }
    volume.gain.setTargetAtTime(0.78, context.currentTime, 0.28);
    musicState(true);
  } catch {
    musicState(false);
    clearTimeout(toastTimeout);
    find("#toast").textContent = "音乐暂时无法播放，请重试";
    toastTimeout = setTimeout(() => find("#toast").textContent = "", 2500);
  } finally {
    music.disabled = false;
    music.removeAttribute("aria-busy");
  }
};

async function registerOffline() {
  if (!("serviceWorker" in navigator) || !window.isSecureContext) return;
  const sw = navigator.serviceWorker;
  let controlled = !!sw.controller;
  sw.addEventListener("controllerchange", () => {
    if (controlled) location.reload();
    controlled = true;
  });
  const registration = await sw.register("./sw.js", {updateViaCache:"none"});
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && navigator.onLine) registration.update().catch(() => {});
  });
}
registerOffline().catch(error => console.warn("离线缓存注册失败",error));
