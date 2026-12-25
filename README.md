# Loopwise

**[Open the app: saavuori.github.io/knitting3D](https://saavuori.github.io/knitting3D/)**

Learn knitting with 3D models you can rotate and zoom. Built with three.js, no build step.

- **Learn**: seven techniques animated with needles and yarn: cast on, knit, purl, yarn over, k2tog, cable cross, bind off.
- **Stitches**: eight swatches with an interactive chart and written rows.
- **Projects**: beanie, cable scarf, cowl and fingerless mitts, revealed step by step as they are knitted.

Installs as an app from Chrome (or Share, Add to Home Screen on iPhone) and works offline.

Every model is yarn geometry, not a texture. `js/knit-core.js` lays the yarn loop by loop from a stitch chart, then lets the strands settle against each other.

    npm start          # http://localhost:8080
    npm run models     # rebuild models/ after editing tools/patterns.mjs

three.js is bundled under its MIT licence (`js/lib/THREE-LICENSE`). Fredoka and Atkinson Hyperlegible Next are used under the SIL Open Font License.
