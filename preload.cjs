const { contextBridge, ipcRenderer: i } = require("electron");
contextBridge.exposeInMainWorld("desk", {
  load: () => i.sendSync("load"),
  save: (s) => i.sendSync("save", s),
  action: (a, d) => i.invoke("action", a, d),
  on: (fn) => {
    const cb = (_, a, d) => fn(a, d);
    i.on("event", cb);
    return () => i.removeListener("event", cb);
  },
});
