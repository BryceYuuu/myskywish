import type { FloatingCityProfile } from './floating-city-types';

// Visually calibrated to the 2026-10-15 expansion artwork. Art coordinates, not GIS.
// All new scenes use the shared rigid plane; no local depth deformation.
export const FLOATING_CITY_47_PROFILES: Record<string, FloatingCityProfile> = {
  "nanjing": {
    "id": "nanjing",
    "palette": "warm",
    "sourceWidth": 1672,
    "sourceHeight": 941,
    "layout": {
      "artBottom": 0.92,
      "desktopCoverage": 0.84
    },
    "depthPlates": [],
    "landmarks": [
      {
        "id": "confucius-temple",
        "label": "夫子庙",
        "u": 0.25,
        "v": 0.56,
        "bounds": {
          "left": 0.105,
          "top": 0.365,
          "right": 0.389,
          "bottom": 0.69
        },
        "zoom": 1.85
      },
      {
        "id": "zhonghua-gate",
        "label": "中华门",
        "u": 0.518,
        "v": 0.452,
        "bounds": {
          "left": 0.385,
          "top": 0.34,
          "right": 0.671,
          "bottom": 0.61
        },
        "zoom": 1.85
      },
      {
        "id": "zifeng-tower",
        "label": "紫峰大厦",
        "u": 0.795,
        "v": 0.34,
        "bounds": {
          "left": 0.757,
          "top": 0.115,
          "right": 0.827,
          "bottom": 0.52
        },
        "zoom": 1.9
      }
    ]
  },
  "suzhou": {
    "id": "suzhou",
    "palette": "coast",
    "sourceWidth": 1672,
    "sourceHeight": 941,
    "layout": {
      "artBottom": 0.89,
      "desktopCoverage": 0.84
    },
    "depthPlates": [],
    "landmarks": [
      {
        "id": "humble-administrator-garden",
        "label": "拙政园",
        "u": 0.285,
        "v": 0.55,
        "bounds": {
          "left": 0.106,
          "top": 0.325,
          "right": 0.406,
          "bottom": 0.665
        },
        "zoom": 1.85
      },
      {
        "id": "tiger-hill-pagoda",
        "label": "虎丘塔",
        "u": 0.534,
        "v": 0.26,
        "bounds": {
          "left": 0.49,
          "top": 0.14,
          "right": 0.557,
          "bottom": 0.36
        },
        "zoom": 2.05
      },
      {
        "id": "gate-to-the-east",
        "label": "东方之门",
        "u": 0.799,
        "v": 0.33,
        "bounds": {
          "left": 0.737,
          "top": 0.145,
          "right": 0.868,
          "bottom": 0.475
        },
        "zoom": 1.9
      }
    ]
  },
  "shenyang": {
    "id": "shenyang",
    "palette": "beijing",
    "sourceWidth": 1672,
    "sourceHeight": 941,
    "layout": {
      "artBottom": 0.89,
      "desktopCoverage": 0.84
    },
    "depthPlates": [],
    "landmarks": [
      {
        "id": "shenyang-imperial-palace",
        "label": "沈阳故宫",
        "u": 0.285,
        "v": 0.57,
        "bounds": {
          "left": 0.12,
          "top": 0.44,
          "right": 0.45,
          "bottom": 0.685
        },
        "zoom": 1.85
      },
      {
        "id": "beiling",
        "label": "北陵",
        "u": 0.505,
        "v": 0.39,
        "bounds": {
          "left": 0.355,
          "top": 0.24,
          "right": 0.666,
          "bottom": 0.5
        },
        "zoom": 1.85
      },
      {
        "id": "liaoning-tv-tower",
        "label": "辽宁广播电视塔",
        "u": 0.777,
        "v": 0.35,
        "bounds": {
          "left": 0.75,
          "top": 0.1,
          "right": 0.806,
          "bottom": 0.562
        },
        "zoom": 1.9
      }
    ]
  },
  "harbin": {
    "id": "harbin",
    "palette": "northern",
    "sourceWidth": 1672,
    "sourceHeight": 941,
    "layout": {
      "artBottom": 0.85,
      "desktopCoverage": 0.84
    },
    "depthPlates": [],
    "landmarks": [
      {
        "id": "saint-sophia",
        "label": "圣索菲亚教堂",
        "u": 0.266,
        "v": 0.42,
        "bounds": {
          "left": 0.19,
          "top": 0.16,
          "right": 0.34,
          "bottom": 0.55
        },
        "zoom": 1.85
      },
      {
        "id": "central-street",
        "label": "中央大街",
        "u": 0.506,
        "v": 0.402,
        "bounds": {
          "left": 0.38,
          "top": 0.2,
          "right": 0.625,
          "bottom": 0.53
        },
        "zoom": 1.85
      },
      {
        "id": "harbin-grand-theatre",
        "label": "哈尔滨大剧院",
        "u": 0.779,
        "v": 0.43,
        "bounds": {
          "left": 0.656,
          "top": 0.32,
          "right": 0.884,
          "bottom": 0.53
        },
        "zoom": 1.85
      }
    ]
  },
  "edinburgh": {
    "id": "edinburgh",
    "palette": "northern",
    "sourceWidth": 1672,
    "sourceHeight": 941,
    "layout": {
      "artBottom": 0.976,
      "desktopCoverage": 0.84
    },
    "depthPlates": [],
    "landmarks": [
      {
        "id": "edinburgh-castle",
        "label": "爱丁堡城堡",
        "u": 0.26,
        "v": 0.225,
        "bounds": {
          "left": 0.12,
          "top": 0.08,
          "right": 0.44,
          "bottom": 0.39
        },
        "zoom": 1.85
      },
      {
        "id": "scott-monument",
        "label": "司各特纪念塔",
        "u": 0.735,
        "v": 0.25,
        "bounds": {
          "left": 0.69,
          "top": 0.03,
          "right": 0.79,
          "bottom": 0.47
        },
        "zoom": 2.1
      },
      {
        "id": "royal-mile",
        "label": "皇家英里大道",
        "u": 0.48,
        "v": 0.49,
        "bounds": {
          "left": 0.33,
          "top": 0.27,
          "right": 0.64,
          "bottom": 0.72
        },
        "zoom": 1.85
      }
    ]
  },
  "manchester": {
    "id": "manchester",
    "palette": "northern",
    "sourceWidth": 1672,
    "sourceHeight": 941,
    "layout": {
      "artBottom": 0.992,
      "desktopCoverage": 0.8
    },
    "depthPlates": [],
    "landmarks": [
      {
        "id": "manchester-town-hall",
        "label": "曼彻斯特市政厅",
        "u": 0.225,
        "v": 0.29,
        "bounds": {
          "left": 0.064,
          "top": 0.015,
          "right": 0.385,
          "bottom": 0.58
        },
        "zoom": 1.75
      },
      {
        "id": "john-rylands-library",
        "label": "约翰·赖兰兹图书馆",
        "u": 0.755,
        "v": 0.61,
        "bounds": {
          "left": 0.625,
          "top": 0.405,
          "right": 0.88,
          "bottom": 0.79
        },
        "zoom": 1.9
      },
      {
        "id": "beetham-tower",
        "label": "比瑟姆塔",
        "u": 0.904,
        "v": 0.22,
        "bounds": {
          "left": 0.865,
          "top": 0.025,
          "right": 0.94,
          "bottom": 0.43
        },
        "zoom": 2.1
      }
    ]
  },
  "los-angeles": {
    "id": "los-angeles",
    "palette": "warm",
    "sourceWidth": 1672,
    "sourceHeight": 941,
    "layout": {
      "artBottom": 0.992,
      "desktopCoverage": 0.84
    },
    "depthPlates": [],
    "landmarks": [
      {
        "id": "griffith-observatory",
        "label": "格里菲斯天文台",
        "u": 0.226,
        "v": 0.465,
        "bounds": {
          "left": 0.08,
          "top": 0.33,
          "right": 0.37,
          "bottom": 0.58
        },
        "zoom": 1.85
      },
      {
        "id": "disney-concert-hall",
        "label": "华特·迪士尼音乐厅",
        "u": 0.605,
        "v": 0.518,
        "bounds": {
          "left": 0.475,
          "top": 0.39,
          "right": 0.73,
          "bottom": 0.64
        },
        "zoom": 2
      },
      {
        "id": "la-skyline",
        "label": "洛杉矶天际线",
        "u": 0.77,
        "v": 0.27,
        "bounds": {
          "left": 0.57,
          "top": 0.01,
          "right": 0.945,
          "bottom": 0.485
        },
        "zoom": 1.7
      }
    ]
  },
  "chicago": {
    "id": "chicago",
    "palette": "coast",
    "sourceWidth": 1672,
    "sourceHeight": 941,
    "layout": {
      "artBottom": 0.978,
      "desktopCoverage": 0.8
    },
    "depthPlates": [],
    "landmarks": [
      {
        "id": "willis-tower",
        "label": "威利斯大厦",
        "u": 0.225,
        "v": 0.23,
        "bounds": {
          "left": 0.195,
          "top": 0.015,
          "right": 0.254,
          "bottom": 0.43
        },
        "zoom": 2.1
      },
      {
        "id": "cloud-gate",
        "label": "云门",
        "u": 0.65,
        "v": 0.595,
        "bounds": {
          "left": 0.61,
          "top": 0.55,
          "right": 0.69,
          "bottom": 0.64
        },
        "zoom": 2.2
      },
      {
        "id": "chicago-river",
        "label": "芝加哥河桥",
        "u": 0.405,
        "v": 0.695,
        "bounds": {
          "left": 0.295,
          "top": 0.59,
          "right": 0.505,
          "bottom": 0.785
        },
        "zoom": 1.95
      }
    ]
  },
  "boston": {
    "id": "boston",
    "palette": "northern",
    "sourceWidth": 1672,
    "sourceHeight": 941,
    "layout": {
      "artBottom": 0.955,
      "desktopCoverage": 0.8
    },
    "depthPlates": [],
    "landmarks": [
      {
        "id": "state-house",
        "label": "马萨诸塞州议会大厦",
        "u": 0.243,
        "v": 0.515,
        "bounds": {
          "left": 0.134,
          "top": 0.38,
          "right": 0.334,
          "bottom": 0.646
        },
        "zoom": 1.7
      },
      {
        "id": "faneuil-hall",
        "label": "法尼尔厅",
        "u": 0.802,
        "v": 0.525,
        "bounds": {
          "left": 0.739,
          "top": 0.39,
          "right": 0.872,
          "bottom": 0.659
        },
        "zoom": 1.75
      },
      {
        "id": "hancock-tower",
        "label": "约翰·汉考克大厦",
        "u": 0.493,
        "v": 0.183,
        "bounds": {
          "left": 0.452,
          "top": 0.027,
          "right": 0.535,
          "bottom": 0.345
        },
        "zoom": 1.6
      }
    ]
  },
  "lisbon": {
    "id": "lisbon",
    "palette": "warm",
    "sourceWidth": 1672,
    "sourceHeight": 941,
    "layout": {
      "artBottom": 0.96,
      "desktopCoverage": 0.84
    },
    "depthPlates": [],
    "landmarks": [
      {
        "id": "belem-tower",
        "label": "贝伦塔",
        "u": 0.146,
        "v": 0.468,
        "bounds": {
          "left": 0.031,
          "top": 0.262,
          "right": 0.322,
          "bottom": 0.653
        },
        "zoom": 1.6
      },
      {
        "id": "jeronimos",
        "label": "热罗尼莫斯修道院",
        "u": 0.445,
        "v": 0.283,
        "bounds": {
          "left": 0.275,
          "top": 0.14,
          "right": 0.608,
          "bottom": 0.426
        },
        "zoom": 1.6
      },
      {
        "id": "april-bridge",
        "label": "四月二十五日大桥",
        "u": 0.77,
        "v": 0.23,
        "bounds": {
          "left": 0.621,
          "top": 0.114,
          "right": 0.913,
          "bottom": 0.359
        },
        "zoom": 1.7
      }
    ]
  },
  "athens": {
    "id": "athens",
    "palette": "coast",
    "sourceWidth": 1672,
    "sourceHeight": 941,
    "layout": {
      "artBottom": 0.945,
      "desktopCoverage": 0.84
    },
    "depthPlates": [],
    "landmarks": [
      {
        "id": "parthenon",
        "label": "帕特农神庙",
        "u": 0.239,
        "v": 0.179,
        "bounds": {
          "left": 0.163,
          "top": 0.117,
          "right": 0.312,
          "bottom": 0.244
        },
        "zoom": 1.7
      },
      {
        "id": "parliament",
        "label": "希腊议会大厦",
        "u": 0.615,
        "v": 0.22,
        "bounds": {
          "left": 0.534,
          "top": 0.155,
          "right": 0.69,
          "bottom": 0.277
        },
        "zoom": 1.8
      },
      {
        "id": "panathenaic-stadium",
        "label": "泛雅典娜体育场",
        "u": 0.843,
        "v": 0.451,
        "bounds": {
          "left": 0.728,
          "top": 0.348,
          "right": 0.951,
          "bottom": 0.556
        },
        "zoom": 1.7
      }
    ]
  },
  "auckland": {
    "id": "auckland",
    "palette": "coast",
    "sourceWidth": 1672,
    "sourceHeight": 941,
    "layout": {
      "artBottom": 0.962,
      "desktopCoverage": 0.8
    },
    "depthPlates": [],
    "landmarks": [
      {
        "id": "sky-tower",
        "label": "天空塔",
        "u": 0.494,
        "v": 0.215,
        "bounds": {
          "left": 0.477,
          "top": 0.054,
          "right": 0.513,
          "bottom": 0.379
        },
        "zoom": 1.65
      },
      {
        "id": "ferry-building",
        "label": "奥克兰渡轮大厦",
        "u": 0.244,
        "v": 0.502,
        "bounds": {
          "left": 0.141,
          "top": 0.369,
          "right": 0.346,
          "bottom": 0.614
        },
        "zoom": 1.65
      },
      {
        "id": "harbour-bridge",
        "label": "奥克兰海港大桥",
        "u": 0.789,
        "v": 0.448,
        "bounds": {
          "left": 0.632,
          "top": 0.373,
          "right": 0.957,
          "bottom": 0.549
        },
        "zoom": 1.6
      }
    ]
  }
};
