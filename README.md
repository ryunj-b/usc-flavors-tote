# USC Flavors tote

A static website. No build step, server code or database.

## Try it
Double-click `index.html`.

## Put it online
Upload everything in this folder, keeping the structure, to any web host.
- As its own page: upload the folder, then visit `yoursite.com/usc-flavors-tote/`.
- As the whole site: upload the contents so `index.html` is at the top level.
- Netlify: drag the folder onto the deploy area.
- GitHub Pages: push the contents to a repository and turn on Pages in its settings.

## Embed it in an existing page
```html
<iframe src="/usc-flavors-tote/" title="USC Flavors tote"
        style="width:100%;height:80vh;border:0"></iframe>
```
Scrolling over the bag tilts it instead of scrolling the page, so leave some space around the frame.

## What to edit
| File | What it holds |
| --- | --- |
| `index.html` | Title, button labels, page description |
| `css/style.css` | Colours, fonts, layout |
| `js/bag.js` | Bag behaviour; the hint sentences are in `hint()`, grocery positions in `spots` |
| `js/groceries.js` | The seven groceries |
| `js/textures.js` | Bag and pouch photos |
| `js/vendor/`, `fonts/` | three.js 0.170.0, cannon-es 0.20.0 and the Archivo font, with their licences |
