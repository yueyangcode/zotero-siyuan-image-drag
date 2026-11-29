(() => {
  const key = Symbol.for("local.zoteroImageDrop");
  window[key]?.abort();
  const controller = new AbortController();
  window[key] = controller;
  const zoteroLink = /^zotero:\/\/open-pdf\/(?:library|groups\/\d+)\/items\/[A-Z0-9]{8}\?page=(\d+)&annotation=([A-Z0-9]{8})$/;
  async function post(path, body) {
    const form = body instanceof FormData;
    const response = await fetch("/api/" + path, {
      method: "POST", headers: form ? {} : {"Content-Type":"application/json"},
      body: form ? body : JSON.stringify(body)
    });
    const result = await response.json();
    if (!response.ok || result.code !== 0) throw Error(result.msg || path);
    return result.data;
  }
  document.addEventListener("drop", async event => {
    const block = event.target.closest?.(".protyle-wysiwyg [data-node-id]");
    if (!block || !block.closest(".protyle-wysiwyg")?.isContentEditable && !block.querySelector('[contenteditable="true"]')) return;
    const html = event.dataTransfer?.getData("text/html");
    if (!html?.includes("zotero://open-pdf/") || !html.includes("data:image/")) return;
    const template = document.createElement("template");
    template.innerHTML = html;
    const anchor = Array.from(template.content.querySelectorAll("a")).find(a => zoteroLink.test(a.getAttribute("href")));
    const image = template.content.querySelector('img[src^="data:image/"]');
    if (!anchor || !image) return;
    const url = anchor.getAttribute("href");
    const [,,id] = url.match(zoteroLink);
    const entry = template.content.querySelector('a[href^="zotero://select/"]');
    const entryURL = entry?.getAttribute("href") || "";
    const pdfLine = "([pdf](" + url + "))";
    const lines = [pdfLine];
    if (/^zotero:\/\/select\/(?:library|groups\/\d+)\/items\/[A-Z0-9]{8}$/.test(entryURL)) {
      const text = entry.textContent.replace(/[\\\[\]*_`<>]/g, "\\$&").replace(/\s+/g, " ").trim();
      lines.push("([" + text + "](" + entryURL + "))");
    }
    const src = image.getAttribute("src");
    if (!/^data:image\/(png|jpeg);base64,[a-zA-Z0-9+/=\s]+$/.test(src)) return;
    const blockID = block.dataset.nodeId;
    event.preventDefault();
    event.stopImmediatePropagation();
    try {
      const comma = src.indexOf(",");
      const bytes = Uint8Array.from(atob(src.slice(comma+1)), c => c.charCodeAt(0));
      const blob = new Blob([bytes], {type:src.slice(5,src.indexOf(";"))});
      const name = "zotero-" + id + (blob.type === "image/png" ? ".png" : ".jpg");
      const form = new FormData();
      form.set("assetsDirPath","/assets/");
      form.append("file[]",blob,name);
      const upload = await post("asset/upload",form);
      const path = upload.succMap?.[name];
      if (!path) throw Error("图片资源未保存");
      await post("block/insertBlock",{previousID:blockID,dataType:"markdown",
        data:"![]("+path+")  \n"+lines.join("  \n")});
    } catch (error) {
      await post("notification/pushErrMsg",{msg:"Zotero 图片批注插入失败："+error.message,timeout:6000});
    }
  }, {capture:true,signal:controller.signal});
})();
