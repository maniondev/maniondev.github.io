// Everything about the wardrobe that might change lives here.
//
// To add an item: put its PNG in the category folder, add a line to that
// category's items, and run `python3 outfits/tools/make_webp.py`.
// An item's file is the category prefix plus its id, unless it sets `file`.
// `pending: true` marks an item that hasn't been bought yet. It shows with a
// Pending tag and can't be logged as worn. Delete the flag once it's bought.
// `ready: false` keeps an item off the page until its PNG has been added.
window.OUTFITS = {
  // Every measurement is a multiple of W, the rendered width of the full shirt
  // image. `left` is measured from the shirt image's left edge.
  stageHeight: 2.445,

  // Order here is the order of the controls. `layer` is the stacking
  // order: untucked, the shirt covers the belt and pants; tucked, they cover it.
  categories: [
    {
      id: "shirt",
      label: "Shirt",
      folder: "shirts",
      prefix: "polo-",
      image: [1200, 1340],
      position: { width: 1, left: 0, top: 0 },
      layer: { untucked: 4, tucked: 1 },
      // Tucked in, the shirt is cut off here, behind the belt, so its hem
      // doesn't stick out past the hips.
      tuckedBottom: 1.003,
      items: [
        { id: "adriatic", name: "Adriatic" },
        { id: "charcoal", name: "Charcoal" },
        { id: "jungle", name: "Jungle" },
        { id: "mist", name: "Mist" },
        { id: "oat", name: "Oat" },
        { id: "steel-blue", name: "Steel blue" },
        { id: "sunset", name: "Sunset" },
        { id: "vanilla", name: "Vanilla" },
        { id: "blue-dot", name: "Blue dot", file: "dress-blue-dot" },
        { id: "blue-floral", name: "Blue floral", file: "dress-blue-floral" },
        { id: "red-dot", name: "Red dot", file: "dress-red-dot" }
      ]
    },
    {
      id: "belt",
      label: "Belt",
      folder: "belts",
      prefix: "belt-",
      image: [1200, 500],
      position: { width: 0.565, left: 0.222, top: 0.9 },
      layer: { untucked: 3, tucked: 3 },
      items: [
        { id: "tan", name: "Tan" },
        { id: "dark-brown", name: "Dark brown" },
        { id: "black", name: "Black" },
        { id: "grey", name: "Grey" }
      ]
    },
    {
      id: "pants",
      label: "Pants",
      folder: "pants",
      prefix: "pants-",
      image: [1000, 2000],
      position: { width: 0.67, left: 0.17, top: 0.98 },
      layer: { untucked: 2, tucked: 2 },
      // Swipes below this height go to the shoes, which sit behind the hems.
      swipeBottom: 2.19,
      items: [
        { id: "khaki", name: "Khaki" },
        { id: "stone", name: "Stone" },
        { id: "brown", name: "Brown" },
        { id: "grey", name: "Grey" },
        { id: "navy", name: "Navy" },
        { id: "black", name: "Black" },
        { id: "bamboo-green", name: "Bamboo green", pending: true },
        { id: "nutmeg", name: "Nutmeg", pending: true },
        { id: "plum", name: "Plum", pending: true }
      ]
    },
    {
      id: "shoes",
      label: "Shoes",
      folder: "shoes",
      prefix: "shoe-",
      image: [1600, 800],
      position: { width: 0.46, left: 0.262, top: 2.192 },
      // A second copy behind the first, offset by these multiples of W. The
      // offset is the distance between the pant legs, so each shoe opening
      // sits under its own leg.
      behind: { left: 0.309, top: 0 },
      layer: { untucked: 1, tucked: 1 },
      items: [
        { id: "tan-square-toe-derby", name: "Tan square toe derby" },
        { id: "cognac-cap-toe-derby", name: "Cognac cap toe derby" },
        { id: "dark-brown-cap-toe-oxford", name: "Dark brown cap toe oxford" },
        { id: "black-plain-toe-derby", name: "Black plain toe derby" },
        { id: "grey-knit-oxford", name: "Grey knit oxford" }
      ]
    }
  ],

  // Changing shoes switches to this belt unless the belt is locked. Shoes not
  // listed here go with any belt, so the belt stays as it is.
  beltForShoes: {
    "tan-square-toe-derby": "tan",
    "cognac-cap-toe-derby": "tan",
    "dark-brown-cap-toe-oxford": "dark-brown",
    "black-plain-toe-derby": "black"
  },

  // These shoes are never shown with any other belt.
  onlyMatchingBelt: ["black-plain-toe-derby"],

  // Old ids in saved outfits and links, and what replaced them.
  renamed: { pants: { "dark-navy": "black" } }
};
