function copyLinkToDefinition(element) {
    const link = `${window.location.href.split("#")[0]}#${element.parentElement.id}`;
    navigator.clipboard.writeText(link);
    window.location.href = `${window.location.href.split("#")[0]}#${element.parentElement.id}`;
    alert(`Copied link:\n${link}`);
}

function openTarget() {
  const hash = location.hash.substring(1);
  let details = null;
  if(hash) details = document.getElementById(`${hash}-details`);
  if(details && details.tagName.toLowerCase() === 'details') details.open = true;
}

window.addEventListener("hashchange", openTarget);
openTarget();

document.addEventListener("mousedown", (event) => {
  const element = event.target.parentElement;
  // Button 0 = Main button (usually left)
  if (element?.classList?.contains("maximizable-image") && !element?.classList?.contains("maximizable-image-active") && event.button === 0) {
    element?.classList?.add("maximizable-image-active")
  }
});

document.addEventListener("mouseup", (event) => {
  const element = event.target.parentElement;
  if (element?.classList?.contains("maximizable-image-active")) {
      element?.classList?.remove("maximizable-image-active")
  }
});