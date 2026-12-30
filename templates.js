// Photo-frame assets and their photo-window coordinates.
const TEMPLATES = [
  {
    "file": "01_Love_Letters_Transparent.png",
    "width": 600,
    "height": 1800,
    "slots": [
      {
        "photo": 1,
        "x": 63,
        "y": 255,
        "width": 474,
        "height": 424,
        "shape": "rectangle"
      },
      {
        "photo": 2,
        "x": 63,
        "y": 777,
        "width": 474,
        "height": 424,
        "shape": "rectangle"
      },
      {
        "photo": 3,
        "x": 63,
        "y": 1299,
        "width": 474,
        "height": 424,
        "shape": "rectangle"
      }
    ],
    "id": 1,
    "name": "Love Letters",
    "description": "A letter worth keeping"
  },
  {
    "file": "02_The_Archive_Transparent.png",
    "width": 600,
    "height": 1800,
    "slots": [
      {
        "photo": 1,
        "x": 76,
        "y": 184,
        "width": 448,
        "height": 340,
        "shape": "rectangle"
      },
      {
        "photo": 2,
        "x": 76,
        "y": 582,
        "width": 448,
        "height": 340,
        "shape": "rectangle"
      },
      {
        "photo": 3,
        "x": 76,
        "y": 980,
        "width": 448,
        "height": 340,
        "shape": "rectangle"
      },
      {
        "photo": 4,
        "x": 76,
        "y": 1378,
        "width": 448,
        "height": 340,
        "shape": "rectangle"
      }
    ],
    "id": 2,
    "name": "The Archive",
    "description": "Analogue film, forever"
  },
  {
    "file": "03_After_Hours_Transparent.png",
    "width": 600,
    "height": 1800,
    "slots": [
      {
        "photo": 1,
        "x": 58,
        "y": 253,
        "width": 484,
        "height": 452,
        "shape": "rectangle"
      },
      {
        "photo": 2,
        "x": 58,
        "y": 767,
        "width": 484,
        "height": 452,
        "shape": "rectangle"
      },
      {
        "photo": 3,
        "x": 58,
        "y": 1281,
        "width": 484,
        "height": 452,
        "shape": "rectangle"
      }
    ],
    "id": 3,
    "name": "After Hours",
    "description": "A little cinematic romance"
  },
  {
    "file": "04_Little_Keepsakes_Transparent.png",
    "width": 600,
    "height": 1800,
    "slots": [
      {
        "photo": 1,
        "x": 67,
        "y": 240,
        "width": 466,
        "height": 422,
        "shape": "ellipse"
      },
      {
        "photo": 2,
        "x": 67,
        "y": 756,
        "width": 466,
        "height": 422,
        "shape": "ellipse"
      },
      {
        "photo": 3,
        "x": 67,
        "y": 1272,
        "width": 466,
        "height": 422,
        "shape": "ellipse"
      }
    ],
    "id": 4,
    "name": "Little Keepsakes",
    "description": "Treasured oval portraits"
  },
  {
    "file": "05_The_Memory_Card_Transparent.png",
    "width": 900,
    "height": 1200,
    "slots": [
      {
        "photo": 1,
        "x": 54,
        "y": 168,
        "width": 384,
        "height": 462,
        "shape": "rectangle"
      },
      {
        "photo": 2,
        "x": 462,
        "y": 168,
        "width": 384,
        "height": 462,
        "shape": "rectangle"
      },
      {
        "photo": 3,
        "x": 54,
        "y": 654,
        "width": 384,
        "height": 462,
        "shape": "rectangle"
      },
      {
        "photo": 4,
        "x": 462,
        "y": 654,
        "width": 384,
        "height": 462,
        "shape": "rectangle"
      }
    ],
    "id": 5,
    "name": "The Memory Card",
    "description": "Four moments in one"
  },
  {
    "file": "06_Postmarked_Transparent.png",
    "width": 600,
    "height": 1600,
    "slots": [
      {
        "photo": 1,
        "x": 38,
        "y": 38,
        "width": 524,
        "height": 724,
        "shape": "rectangle"
      },
      {
        "photo": 2,
        "x": 38,
        "y": 838,
        "width": 524,
        "height": 724,
        "shape": "rectangle"
      }
    ],
    "id": 6,
    "name": "Postmarked",
    "description": "Two postage-stamp portraits"
  },
  {
    "file": "07_Stardust_Ivory_Transparent.png",
    "width": 600,
    "height": 1800,
    "slots": [
      {
        "photo": 1,
        "x": 44,
        "y": 44,
        "width": 512,
        "height": 410,
        "shape": "rectangle"
      },
      {
        "photo": 2,
        "x": 44,
        "y": 478,
        "width": 512,
        "height": 410,
        "shape": "rectangle"
      },
      {
        "photo": 3,
        "x": 44,
        "y": 912,
        "width": 512,
        "height": 410,
        "shape": "rectangle"
      },
      {
        "photo": 4,
        "x": 44,
        "y": 1346,
        "width": 512,
        "height": 410,
        "shape": "rectangle"
      }
    ],
    "id": 7,
    "name": "Stardust Ivory",
    "description": "A little ivory magic"
  },
  {
    "file": "08_Stardust_Wine_Transparent.png",
    "width": 600,
    "height": 1800,
    "slots": [
      {
        "photo": 1,
        "x": 44,
        "y": 44,
        "width": 512,
        "height": 410,
        "shape": "rectangle"
      },
      {
        "photo": 2,
        "x": 44,
        "y": 478,
        "width": 512,
        "height": 410,
        "shape": "rectangle"
      },
      {
        "photo": 3,
        "x": 44,
        "y": 912,
        "width": 512,
        "height": 410,
        "shape": "rectangle"
      },
      {
        "photo": 4,
        "x": 44,
        "y": 1346,
        "width": 512,
        "height": 410,
        "shape": "rectangle"
      }
    ],
    "id": 8,
    "name": "Stardust Wine",
    "description": "Deep wine and delicate stars"
  }
];
