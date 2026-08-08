let selectedTags = [];
let selectedOption = "option1";
let selectedTypes = [];
const searchForm = document.getElementsByClassName("search-form")[0];
searchForm.addEventListener("change", (event) => {
    if (event.target.name === "tag") {
        if (event.target.checked) selectedTags.push(event.target.id);
        if (!event.target.checked) selectedTags.splice(selectedTags.indexOf(event.target.id), 1);
    } else if (event.target.name === "type") {
        if (event.target.checked) selectedTypes.push(event.target.id);
        if (!event.target.checked) selectedTypes.splice(selectedTypes.indexOf(event.target.id), 1);
    } else if (event.target.name === "option") selectedOption = event.target.id;
    loadScreenshots();
}, false);

async function loadScreenshots() {
    const list = document.getElementsByClassName("gallery-items")[0];
    const result = await (await fetch("/TDW/GallerySummary.json")).json();
    list.innerHTML = "";
    for (const { type, description, author, uploadedAt, tags, filesPaths, filesLinks  } of result.items.reverse()) {
        const newDiv = document.createElement('div');
        if (selectedTags.length > 0 || selectedTypes.length > 0) {
            let shouldBeDisplayed = true;
            switch (selectedOption) {
                // Match items that:
                case "option1": { // include the selected tags
                    if (selectedTypes.length === 0) shouldBeDisplayed = selectedTags.every(selectedTag => tags.includes(selectedTag));
                    if (selectedTypes.length > 0) shouldBeDisplayed = selectedTypes.includes(type) && selectedTags.every(selectedTag => tags.includes(selectedTag));
                    break;
                }
                case "option2": { // have exactly the selected tags
                    if (selectedTypes.length === 0) shouldBeDisplayed = selectedTags.toSorted().toString() === tags.toSorted().toString();
                    if (selectedTypes.length > 0) shouldBeDisplayed = selectedTypes.includes(type) && selectedTags.toSorted().toString() === tags.toSorted().toString();
                    break;
                }
                case "option3": { // include at least one of the selected tags
                    if (selectedTypes.length === 0) shouldBeDisplayed = selectedTags.some((tag) => tags.includes(tag));
                    if (selectedTypes.length > 0) shouldBeDisplayed = selectedTypes.includes(type) && selectedTags.some((tag) => tags.includes(tag));
                    break;
                }
                default:break;
            }
            if (!shouldBeDisplayed) continue;
        }
        let content = `
            <div class="gallery-item">
                <span>${description}</span>
                <br/><br/>
                <span><b>Author/Uploader: </b>${author}</span>
                <br/>
                <span><b>Upload date: </b>${new Date(parseInt(uploadedAt)*1000).toLocaleString("en-US", { timeZone: "GMT" })} GMT</span>
                <br/>
                <span><b>Tags: </b>${tags.join(", ")}</span>
                <br/><br/>
            `;
        const hasMultipleFiles = [...filesPaths, ...filesLinks].length > 1;
        if (filesPaths.length > 0 || filesLinks.length > 0) {
            if (hasMultipleFiles) content += `
                <span>Contains multiple images/videos</span>
                <div class="imagelist">
            `;
            for (const fileURI of [...filesPaths, ...filesLinks]) {
                if (type === "screenshot") {
                    content += `<div class="maximizable-image"><img src="${fileURI}" width="550" height="300"/></div>`;
                } else if (type === "video") {
                    if (fileURI.startsWith("https://")) {
                        content += `<div class="vid"><iframe src="${fileURI}" width="550" height="300"></iframe></div>`;
                    } else {
                        content += `<div class="vid"><video src="${fileURI}" width="550" height="300" controls></video></div>`;
                    }
                }
            }
            if (hasMultipleFiles) content += `</div>`;
        }
        content += `</div>`;
        newDiv.innerHTML += content;
        list.appendChild(newDiv);
    }
}
loadScreenshots();