// Run before publishing voice assets. Check actual game pools, including polyphones.
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.join(__dirname, "../current");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
const context = vm.createContext({ window: {} });
vm.runInContext(read("assets/audio/manifest.js"), context);
const audio = context.window.BETA_WORDS_AUDIO;
const source = read("app.js");
const pool = (name) => {
  const start = source.indexOf("const " + name + " = ");
  if (start < 0) throw Error(name);
  return vm.runInContext(source.slice(start, source.indexOf(";", start) + 1) + name, context);
};
const words = pool("WORDS");
const quiz = pool("PINYIN_WORDS").map(x => x.word);
const colors = pool("STROOP_COLORS").map(x => x.name);
const idioms = pool("IDIOMS");
const prompts = Object.values(pool("VOICE_VARIANTS")).flat();
const key = (text) => "word." + Array.from(text, c => "u" + c.codePointAt(0).toString(16)).join("-");
const available = k => audio[k] && audio[k].endsWith(".mp3") && fs.existsSync(path.join(root, audio[k]));
function check(label, entries, id = key) {
  const missing = entries.filter(x => !available(id(x)));
  console.log(label, entries.length - missing.length, "/", entries.length, missing.map(x => x.text || x).join(" "));
  if (missing.length) process.exitCode = 1;
}
check("识字", words);
check("拼音和听音", quiz);
check("颜色", colors);
check("成语填字", [...new Set(idioms.flatMap(x => x.blankSlots.map(i => x.value[i] === "长" && x.id === "ymzz" ? "长(zhǎng)" : x.value[i])))],
  x => x === "长(zhǎng)" ? "word.zhang3" : key(x));
check("完整成语", idioms.map(x => x.value));
check("提示与鼓励", prompts, x => x.key);
