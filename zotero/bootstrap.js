const bindings = new Map();
function drag(event, reader) {
  const data = event.dataTransfer.getData('zotero/annotation');
  const preview = event.target.closest?.('.annotation .preview');
  let key, image;
  if (preview?.querySelector('.icon-image')) {
    key = preview.querySelector('.page')?.id.slice(5);
    image = preview.querySelector('.image img')?.getAttribute('src');
  } else {
    if (!data) return;
    let annotations;
    try { annotations = JSON.parse(data); } catch { return; }
    if (annotations.length !== 1 || annotations[0].type !== 'image') return;
    ({id:key, image} = annotations[0]);
  }
  if (!/^[A-Z0-9]{8}$/.test(key) || !/^data:image\/(?:png|jpeg);base64,[A-Za-z0-9+/=\s]+$/.test(image)) return;
  const parent = Zotero.Items.get(reader.itemID);
  const item = Zotero.Items.getByLibraryAndKey(parent.libraryID, key);
  if (!item || item.parentItemID !== parent.id) return;
  const index = JSON.parse(item.annotationPosition).pageIndex;
  const library = Zotero.Libraries.get(parent.libraryID);
  const scope = library.libraryType === 'group' ? 'groups/' + library.groupID : 'library';
  const url = 'zotero://open-pdf/' + scope + '/items/' + parent.key + '?page=' + (index+1) + '&annotation=' + key;
  const doc = reader._iframeWindow.document;
  const p = doc.createElement('p'), img = doc.createElement('img'), a = doc.createElement('a');
  img.src = image;
  a.href = url;
  a.textContent = 'pdf';
  p.append(img, doc.createElement('br'), '(', a, ')');
  const entry = parent.parentItemID ? Zotero.Items.get(parent.parentItemID) : parent;
  const citation = doc.createElement('a');
  citation.href = 'zotero://select/' + scope + '/items/' + entry.key;
  const itemData = Zotero.Utilities.Item.itemToCSLJSON(entry);
  const formatted = Zotero.EditorInstanceUtilities.formatCitation({
    citationItems: [{itemData, locator: item.annotationPageLabel || String(index + 1)}]
  });
  const template = doc.createElement('template');
  template.innerHTML = formatted;
  citation.textContent = template.content.querySelector('.citation-item')?.textContent || entry.getDisplayTitle();
  p.append(doc.createElement('br'), '(', citation, ')');
  event.dataTransfer.setData('text/html', p.outerHTML);
  event.dataTransfer.setData('text/plain', p.textContent + ' ' + url + ' ' + citation.href);
}
function attach({reader,doc}) {
  if (!doc || bindings.has(doc) || reader.type && reader.type !== 'pdf') return;
  const onDrag = event => drag(event, reader);
  const onLoad = event => {
    if (event.target.localName === 'iframe') attach({reader,doc:event.target.contentDocument});
  };
  function detach() {
    doc.removeEventListener('dragstart', onDrag);
    doc.removeEventListener('load', onLoad, true);
    doc.defaultView?.removeEventListener('unload', detach);
    bindings.delete(doc);
  }
  bindings.set(doc,detach);
  doc.addEventListener('dragstart', onDrag);
  doc.addEventListener('load', onLoad, true);
  doc.defaultView.addEventListener('unload',detach);
  for (const frame of doc.querySelectorAll('iframe')) attach({reader,doc:frame.contentDocument});
}
async function startup() {
  await Zotero.initializationPromise;
  Zotero.Reader.registerEventListener('renderToolbar', attach, 'siyuan-image-drag@local');
  Zotero.Reader.registerEventListener('renderSidebarAnnotationHeader', attach, 'siyuan-image-drag@local');
  for (const reader of Zotero.Reader._readers) attach({reader,doc:reader._iframeWindow?.document});
}
function shutdown() {
  Zotero.Reader.unregisterEventListener('renderToolbar', attach);
  Zotero.Reader.unregisterEventListener('renderSidebarAnnotationHeader', attach);
  for (const detach of bindings.values()) detach();
}
function install() {}
function uninstall() {}
