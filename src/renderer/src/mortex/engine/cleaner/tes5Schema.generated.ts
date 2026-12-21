/* eslint-disable */
// Généré par scripts/xedit-schema.mjs depuis les définitions de xEdit
// (https://github.com/TES5Edit/TES5Edit, licence MPL 2.0). Ne pas modifier à la main.
import type { ISchema } from "./schema";

export const TES5_SCHEMA: ISchema = {
  source: "TES5Edit 4.1.5f wbDefinitionsTES5.pas (MPL 2.0)",
  records: {
    ACHR: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "VMAD",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2, p: "ignore" },
            { t: "int", n: 2, p: "ignore" },
            {
              t: "array",
              e: {
                t: "struct",
                m: [
                  { t: "bytes", n: 0 },
                  { t: "int", n: 1 },
                  {
                    t: "array",
                    e: {
                      t: "struct",
                      m: [
                        { t: "bytes", n: 0 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "raw" },
                      ],
                    },
                    c: -2,
                    sorted: true,
                  },
                ],
              },
              c: -2,
              sorted: true,
            },
          ],
        },
      },
      { sig: "NAME", v: { t: "fid" } },
      { sig: "XEZN", v: { t: "fid" } },
      { sig: "XRGD", v: { t: "bytes", n: 0 } },
      { sig: "XRGB", v: { t: "bytes", n: 0 } },
      {
        g: [
          { sig: "XPRD", v: { t: "float", d: 6, scale: 1 } },
          { sig: "XPPA", v: { t: "empty" } },
          { sig: "INAM", v: { t: "fid" } },
          {
            g: [
              { sig: "SCHR", v: { t: "bytes", n: 0 } },
              { sig: "SCDA", v: { t: "bytes", n: 0 } },
              { sig: "SCTX", v: { t: "bytes", n: 0 } },
              { sig: "QNAM", v: { t: "bytes", n: 0 } },
              { sig: "SCRO", v: { t: "bytes", n: 0 } },
            ],
          },
          { r: { sig: "PDTO", v: { t: "struct", m: [{ t: "int", n: 4 }, { t: "raw" }] } } },
          { sig: "TNAM", v: { t: "fid" } },
        ],
      },
      { sig: "XLCM", v: { t: "int", n: 4 } },
      { sig: "XMRC", v: { t: "fid" } },
      { sig: "XCNT", v: { t: "int", n: 4 } },
      { sig: "XRDS", v: { t: "float", d: 6, scale: 1 } },
      { sig: "XHLP", v: { t: "float", d: 6, scale: 1 } },
      { r: { sig: "XLKR", v: { t: "struct", m: [{ t: "fid" }, { t: "fid" }] } }, sorted: true },
      {
        g: [
          { sig: "XAPD", v: { t: "int", n: 1 } },
          {
            r: {
              sig: "XAPR",
              v: { t: "struct", m: [{ t: "fid" }, { t: "float", d: 6, scale: 1 }] },
            },
            sorted: true,
          },
        ],
      },
      {
        sig: "XCLP",
        v: {
          t: "struct",
          m: [
            {
              t: "struct",
              m: [
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "bytes", n: 1 },
              ],
            },
            {
              t: "struct",
              m: [
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "bytes", n: 1 },
              ],
            },
          ],
        },
      },
      { sig: "XLCN", v: { t: "fid" } },
      { sig: "XLRL", v: { t: "fid", p: "benignIfAdded" }, p: "benignIfAdded" },
      { sig: "XIS2", v: { t: "empty" } },
      { sig: "XLRT", v: { t: "array", e: { t: "fid" }, c: 0, sorted: false } },
      { sig: "XHOR", v: { t: "fid" } },
      { sig: "XHTW", v: { t: "float", d: 6, scale: 1 } },
      { sig: "XFVC", v: { t: "float", d: 6, scale: 1 } },
      {
        sig: "XESP",
        v: {
          t: "struct",
          m: [{ t: "fid" }, { t: "int", n: 1 }, { t: "bytes", n: 3, p: "ignore" }],
        },
      },
      {
        g: [
          { sig: "XOWN", v: { t: "fid" } },
          { sig: "XRNK", v: { t: "int", n: 4 } },
        ],
      },
      { sig: "XEMI", v: { t: "fid" } },
      { sig: "XMBR", v: { t: "fid" } },
      { sig: "XIBS", v: { t: "empty" } },
      { sig: "XSCL", v: { t: "float", d: 6, scale: 1 } },
      {
        sig: "DATA",
        v: {
          t: "struct",
          m: [
            {
              t: "struct",
              m: [
                { t: "float", d: 6, scale: 1 },
                { t: "float", d: 6, scale: 1 },
                { t: "float", d: 6, scale: 1 },
              ],
            },
            {
              t: "struct",
              m: [
                { t: "float", d: 4, scale: 57.29577951308232, angle: true },
                { t: "float", d: 4, scale: 57.29577951308232, angle: true },
                { t: "float", d: 4, scale: 57.29577951308232, angle: true },
              ],
            },
          ],
        },
      },
    ],
    ACTI: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "VMAD",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2, p: "ignore" },
            { t: "int", n: 2, p: "ignore" },
            {
              t: "array",
              e: {
                t: "struct",
                m: [
                  { t: "bytes", n: 0 },
                  { t: "int", n: 1 },
                  {
                    t: "array",
                    e: {
                      t: "struct",
                      m: [
                        { t: "bytes", n: 0 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "raw" },
                      ],
                    },
                    c: -2,
                    sorted: true,
                  },
                ],
              },
              c: -2,
              sorted: true,
            },
          ],
        },
      },
      {
        sig: "OBND",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
          ],
        },
      },
      { sig: "FULL", v: { t: "lstr" } },
      {
        g: [
          { sig: "MODL", v: { t: "str" } },
          { sig: "MODT", v: { t: "raw" } },
          {
            sig: "MODS",
            v: {
              t: "array",
              e: { t: "struct", m: [{ t: "bytes", n: 0 }, { t: "fid" }, { t: "int", n: 4 }] },
              c: -1,
              sorted: true,
            },
          },
        ],
      },
      {
        g: [
          {
            sig: "DEST",
            v: {
              t: "struct",
              m: [
                { t: "int", n: 4 },
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "bytes", n: 2 },
              ],
            },
          },
          {
            r: {
              g: [
                {
                  sig: "DSTD",
                  v: {
                    t: "struct",
                    m: [
                      { t: "int", n: 1 },
                      { t: "int", n: 1 },
                      { t: "int", n: 1 },
                      { t: "int", n: 1 },
                      { t: "int", n: 4 },
                      { t: "fid" },
                      { t: "fid" },
                      { t: "int", n: 4 },
                    ],
                  },
                },
                {
                  g: [
                    { sig: "DMDL", v: { t: "str" } },
                    { sig: "DMDT", v: { t: "raw" } },
                    {
                      sig: "DMDS",
                      v: {
                        t: "array",
                        e: {
                          t: "struct",
                          m: [{ t: "bytes", n: 0 }, { t: "fid" }, { t: "int", n: 4 }],
                        },
                        c: -1,
                        sorted: true,
                      },
                    },
                  ],
                },
                { sig: "DSTF", v: { t: "empty" } },
              ],
            },
          },
        ],
      },
      { sig: "KSIZ", v: { t: "int", n: 4, p: "benign" }, p: "benign" },
      { sig: "KWDA", v: { t: "array", e: { t: "fid" }, c: 0, sorted: true } },
      {
        sig: "PNAM",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "int", n: 1 },
          ],
        },
      },
      { sig: "SNAM", v: { t: "fid" } },
      { sig: "VNAM", v: { t: "fid" } },
      { sig: "WNAM", v: { t: "fid" } },
      { sig: "RNAM", v: { t: "lstr" } },
      { sig: "FNAM", v: { t: "int", n: 2 } },
      { sig: "KNAM", v: { t: "fid" } },
    ],
    TACT: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "VMAD",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2, p: "ignore" },
            { t: "int", n: 2, p: "ignore" },
            {
              t: "array",
              e: {
                t: "struct",
                m: [
                  { t: "bytes", n: 0 },
                  { t: "int", n: 1 },
                  {
                    t: "array",
                    e: {
                      t: "struct",
                      m: [
                        { t: "bytes", n: 0 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "raw" },
                      ],
                    },
                    c: -2,
                    sorted: true,
                  },
                ],
              },
              c: -2,
              sorted: true,
            },
          ],
        },
      },
      {
        sig: "OBND",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
          ],
        },
      },
      { sig: "FULL", v: { t: "lstr" } },
      {
        g: [
          { sig: "MODL", v: { t: "str" } },
          { sig: "MODT", v: { t: "raw" } },
          {
            sig: "MODS",
            v: {
              t: "array",
              e: { t: "struct", m: [{ t: "bytes", n: 0 }, { t: "fid" }, { t: "int", n: 4 }] },
              c: -1,
              sorted: true,
            },
          },
        ],
      },
      {
        g: [
          {
            sig: "DEST",
            v: {
              t: "struct",
              m: [
                { t: "int", n: 4 },
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "bytes", n: 2 },
              ],
            },
          },
          {
            r: {
              g: [
                {
                  sig: "DSTD",
                  v: {
                    t: "struct",
                    m: [
                      { t: "int", n: 1 },
                      { t: "int", n: 1 },
                      { t: "int", n: 1 },
                      { t: "int", n: 1 },
                      { t: "int", n: 4 },
                      { t: "fid" },
                      { t: "fid" },
                      { t: "int", n: 4 },
                    ],
                  },
                },
                {
                  g: [
                    { sig: "DMDL", v: { t: "str" } },
                    { sig: "DMDT", v: { t: "raw" } },
                    {
                      sig: "DMDS",
                      v: {
                        t: "array",
                        e: {
                          t: "struct",
                          m: [{ t: "bytes", n: 0 }, { t: "fid" }, { t: "int", n: 4 }],
                        },
                        c: -1,
                        sorted: true,
                      },
                    },
                  ],
                },
                { sig: "DSTF", v: { t: "empty" } },
              ],
            },
          },
        ],
      },
      { sig: "KSIZ", v: { t: "int", n: 4, p: "benign" }, p: "benign" },
      { sig: "KWDA", v: { t: "array", e: { t: "fid" }, c: 0, sorted: true } },
      { sig: "PNAM", v: { t: "bytes", n: 0, p: "ignore" }, p: "ignore" },
      { sig: "SNAM", v: { t: "fid" } },
      { sig: "FNAM", v: { t: "bytes", n: 0, p: "ignore" }, p: "ignore" },
      { sig: "VNAM", v: { t: "fid" } },
    ],
    ALCH: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "OBND",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
          ],
        },
      },
      { sig: "FULL", v: { t: "lstr" } },
      { sig: "KSIZ", v: { t: "int", n: 4, p: "benign" }, p: "benign" },
      { sig: "KWDA", v: { t: "array", e: { t: "fid" }, c: 0, sorted: true } },
      { sig: "DESC", v: { t: "lstr" } },
      {
        g: [
          { sig: "MODL", v: { t: "str" } },
          { sig: "MODT", v: { t: "raw" } },
          {
            sig: "MODS",
            v: {
              t: "array",
              e: { t: "struct", m: [{ t: "bytes", n: 0 }, { t: "fid" }, { t: "int", n: 4 }] },
              c: -1,
              sorted: true,
            },
          },
        ],
      },
      {
        g: [
          {
            sig: "DEST",
            v: {
              t: "struct",
              m: [
                { t: "int", n: 4 },
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "bytes", n: 2 },
              ],
            },
          },
          {
            r: {
              g: [
                {
                  sig: "DSTD",
                  v: {
                    t: "struct",
                    m: [
                      { t: "int", n: 1 },
                      { t: "int", n: 1 },
                      { t: "int", n: 1 },
                      { t: "int", n: 1 },
                      { t: "int", n: 4 },
                      { t: "fid" },
                      { t: "fid" },
                      { t: "int", n: 4 },
                    ],
                  },
                },
                {
                  g: [
                    { sig: "DMDL", v: { t: "str" } },
                    { sig: "DMDT", v: { t: "raw" } },
                    {
                      sig: "DMDS",
                      v: {
                        t: "array",
                        e: {
                          t: "struct",
                          m: [{ t: "bytes", n: 0 }, { t: "fid" }, { t: "int", n: 4 }],
                        },
                        c: -1,
                        sorted: true,
                      },
                    },
                  ],
                },
                { sig: "DSTF", v: { t: "empty" } },
              ],
            },
          },
        ],
      },
      {
        g: [
          { sig: "ICON", v: { t: "str" } },
          { sig: "MICO", v: { t: "str" } },
        ],
      },
      { sig: "YNAM", v: { t: "fid" } },
      { sig: "ZNAM", v: { t: "fid" } },
      { sig: "ETYP", v: { t: "fid" } },
      { sig: "DATA", v: { t: "float", d: 6, scale: 1 } },
      {
        sig: "ENIT",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            { t: "fid" },
            { t: "float", d: 6, scale: 1 },
            { t: "fid" },
          ],
        },
      },
      {
        r: {
          g: [
            { sig: "EFID", v: { t: "fid" } },
            {
              sig: "EFIT",
              v: {
                t: "struct",
                m: [
                  { t: "float", d: 6, scale: 1 },
                  { t: "int", n: 4 },
                  { t: "int", n: 4 },
                ],
              },
            },
            {
              r: {
                g: [
                  {
                    sig: "CTDA",
                    v: {
                      t: "struct",
                      m: [
                        { t: "int", n: 1 },
                        { t: "bytes", n: 3, p: "ignore" },
                        { t: "raw" },
                        { t: "int", n: 2 },
                        { t: "bytes", n: 2, p: "ignore" },
                        { t: "raw" },
                        { t: "raw" },
                        { t: "int", n: 4 },
                        { t: "raw" },
                        { t: "int", n: 4 },
                      ],
                    },
                  },
                  { sig: "CIS1", v: { t: "str" } },
                  { sig: "CIS2", v: { t: "str" } },
                ],
              },
            },
          ],
        },
      },
    ],
    AMMO: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "OBND",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
          ],
        },
      },
      { sig: "FULL", v: { t: "lstr" } },
      {
        g: [
          { sig: "MODL", v: { t: "str" } },
          { sig: "MODT", v: { t: "raw" } },
          {
            sig: "MODS",
            v: {
              t: "array",
              e: { t: "struct", m: [{ t: "bytes", n: 0 }, { t: "fid" }, { t: "int", n: 4 }] },
              c: -1,
              sorted: true,
            },
          },
        ],
      },
      {
        g: [
          { sig: "ICON", v: { t: "str" } },
          { sig: "MICO", v: { t: "str" } },
        ],
      },
      {
        g: [
          {
            sig: "DEST",
            v: {
              t: "struct",
              m: [
                { t: "int", n: 4 },
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "bytes", n: 2 },
              ],
            },
          },
          {
            r: {
              g: [
                {
                  sig: "DSTD",
                  v: {
                    t: "struct",
                    m: [
                      { t: "int", n: 1 },
                      { t: "int", n: 1 },
                      { t: "int", n: 1 },
                      { t: "int", n: 1 },
                      { t: "int", n: 4 },
                      { t: "fid" },
                      { t: "fid" },
                      { t: "int", n: 4 },
                    ],
                  },
                },
                {
                  g: [
                    { sig: "DMDL", v: { t: "str" } },
                    { sig: "DMDT", v: { t: "raw" } },
                    {
                      sig: "DMDS",
                      v: {
                        t: "array",
                        e: {
                          t: "struct",
                          m: [{ t: "bytes", n: 0 }, { t: "fid" }, { t: "int", n: 4 }],
                        },
                        c: -1,
                        sorted: true,
                      },
                    },
                  ],
                },
                { sig: "DSTF", v: { t: "empty" } },
              ],
            },
          },
        ],
      },
      { sig: "YNAM", v: { t: "fid" } },
      { sig: "ZNAM", v: { t: "fid" } },
      { sig: "DESC", v: { t: "lstr" } },
      { sig: "KSIZ", v: { t: "int", n: 4, p: "benign" }, p: "benign" },
      { sig: "KWDA", v: { t: "array", e: { t: "fid" }, c: 0, sorted: true } },
      {
        sig: "DATA",
        v: {
          t: "struct",
          m: [
            { t: "fid" },
            { t: "int", n: 4 },
            { t: "float", d: 6, scale: 1 },
            { t: "int", n: 4 },
            { t: "float", d: 6, scale: 1 },
          ],
        },
      },
      { sig: "ONAM", v: { t: "str" } },
    ],
    ANIO: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        g: [
          { sig: "MODL", v: { t: "str" } },
          { sig: "MODT", v: { t: "raw" } },
          {
            sig: "MODS",
            v: {
              t: "array",
              e: { t: "struct", m: [{ t: "bytes", n: 0 }, { t: "fid" }, { t: "int", n: 4 }] },
              c: -1,
              sorted: true,
            },
          },
        ],
      },
      { sig: "BNAM", v: { t: "str" } },
    ],
    ARMO: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "VMAD",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2, p: "ignore" },
            { t: "int", n: 2, p: "ignore" },
            {
              t: "array",
              e: {
                t: "struct",
                m: [
                  { t: "bytes", n: 0 },
                  { t: "int", n: 1 },
                  {
                    t: "array",
                    e: {
                      t: "struct",
                      m: [
                        { t: "bytes", n: 0 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "raw" },
                      ],
                    },
                    c: -2,
                    sorted: true,
                  },
                ],
              },
              c: -2,
              sorted: true,
            },
          ],
        },
      },
      {
        sig: "OBND",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
          ],
        },
      },
      { sig: "FULL", v: { t: "lstr" } },
      { sig: "EITM", v: { t: "fid" } },
      { sig: "EAMT", v: { t: "int", n: 2 } },
      {
        g: [
          { sig: "ICON", v: { t: "str" } },
          { sig: "MICO", v: { t: "str" } },
        ],
      },
      {
        g: [
          { sig: "ICO2", v: { t: "str" } },
          { sig: "MIC2", v: { t: "str" } },
        ],
      },
      {
        g: [
          {
            sig: "BOD2",
            v: {
              t: "struct",
              m: [{ t: "int", n: 4 }, { t: "raw" }, { t: "raw" }, { t: "int", n: 4 }],
            },
          },
          {
            sig: "BODT",
            v: {
              t: "struct",
              m: [
                { t: "int", n: 4 },
                { t: "int", n: 1 },
                { t: "bytes", n: 3, p: "ignore" },
                { t: "int", n: 4 },
              ],
            },
          },
        ],
        union: true,
      },
      {
        g: [
          {
            sig: "DEST",
            v: {
              t: "struct",
              m: [
                { t: "int", n: 4 },
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "bytes", n: 2 },
              ],
            },
          },
          {
            r: {
              g: [
                {
                  sig: "DSTD",
                  v: {
                    t: "struct",
                    m: [
                      { t: "int", n: 1 },
                      { t: "int", n: 1 },
                      { t: "int", n: 1 },
                      { t: "int", n: 1 },
                      { t: "int", n: 4 },
                      { t: "fid" },
                      { t: "fid" },
                      { t: "int", n: 4 },
                    ],
                  },
                },
                {
                  g: [
                    { sig: "DMDL", v: { t: "str" } },
                    { sig: "DMDT", v: { t: "raw" } },
                    {
                      sig: "DMDS",
                      v: {
                        t: "array",
                        e: {
                          t: "struct",
                          m: [{ t: "bytes", n: 0 }, { t: "fid" }, { t: "int", n: 4 }],
                        },
                        c: -1,
                        sorted: true,
                      },
                    },
                  ],
                },
                { sig: "DSTF", v: { t: "empty" } },
              ],
            },
          },
        ],
      },
      { sig: "YNAM", v: { t: "fid" } },
      { sig: "ZNAM", v: { t: "fid" } },
      { sig: "BMCT", v: { t: "str" } },
      { sig: "ETYP", v: { t: "fid" } },
      { sig: "BIDS", v: { t: "fid" } },
      { sig: "BAMT", v: { t: "fid" } },
      { sig: "RNAM", v: { t: "fid" } },
      { sig: "KSIZ", v: { t: "int", n: 4, p: "benign" }, p: "benign" },
      { sig: "KWDA", v: { t: "array", e: { t: "fid" }, c: 0, sorted: true } },
      { sig: "DESC", v: { t: "lstr" } },
      { r: { sig: "MODL", v: { t: "fid" } } },
      {
        sig: "DATA",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 4 },
            { t: "float", d: 6, scale: 1 },
          ],
        },
      },
      { sig: "DNAM", v: { t: "int", n: 4 } },
      { sig: "TNAM", v: { t: "fid" } },
    ],
    ARMA: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        g: [
          {
            sig: "BOD2",
            v: {
              t: "struct",
              m: [{ t: "int", n: 4 }, { t: "raw" }, { t: "raw" }, { t: "int", n: 4 }],
            },
          },
          {
            sig: "BODT",
            v: {
              t: "struct",
              m: [
                { t: "int", n: 4 },
                { t: "int", n: 1 },
                { t: "bytes", n: 3, p: "ignore" },
                { t: "int", n: 4 },
              ],
            },
          },
        ],
        union: true,
      },
      { sig: "RNAM", v: { t: "fid" } },
      {
        sig: "DNAM",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "bytes", n: 2 },
            { t: "int", n: 1 },
            { t: "bytes", n: 1 },
            { t: "float", d: 6, scale: 1 },
          ],
        },
      },
      { sig: "NAM0", v: { t: "fid" } },
      { sig: "NAM1", v: { t: "fid" } },
      { sig: "NAM2", v: { t: "fid" } },
      { sig: "NAM3", v: { t: "fid" } },
      { r: { sig: "MODL", v: { t: "fid" } }, sorted: true },
      { sig: "SNDD", v: { t: "fid" } },
      { sig: "ONAM", v: { t: "fid" } },
    ],
    BOOK: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "VMAD",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2, p: "ignore" },
            { t: "int", n: 2, p: "ignore" },
            {
              t: "array",
              e: {
                t: "struct",
                m: [
                  { t: "bytes", n: 0 },
                  { t: "int", n: 1 },
                  {
                    t: "array",
                    e: {
                      t: "struct",
                      m: [
                        { t: "bytes", n: 0 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "raw" },
                      ],
                    },
                    c: -2,
                    sorted: true,
                  },
                ],
              },
              c: -2,
              sorted: true,
            },
          ],
        },
      },
      {
        sig: "OBND",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
          ],
        },
      },
      { sig: "FULL", v: { t: "lstr" } },
      {
        g: [
          { sig: "MODL", v: { t: "str" } },
          { sig: "MODT", v: { t: "raw" } },
          {
            sig: "MODS",
            v: {
              t: "array",
              e: { t: "struct", m: [{ t: "bytes", n: 0 }, { t: "fid" }, { t: "int", n: 4 }] },
              c: -1,
              sorted: true,
            },
          },
        ],
      },
      {
        g: [
          { sig: "ICON", v: { t: "str" } },
          { sig: "MICO", v: { t: "str" } },
        ],
      },
      { sig: "DESC", v: { t: "lstr" } },
      {
        g: [
          {
            sig: "DEST",
            v: {
              t: "struct",
              m: [
                { t: "int", n: 4 },
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "bytes", n: 2 },
              ],
            },
          },
          {
            r: {
              g: [
                {
                  sig: "DSTD",
                  v: {
                    t: "struct",
                    m: [
                      { t: "int", n: 1 },
                      { t: "int", n: 1 },
                      { t: "int", n: 1 },
                      { t: "int", n: 1 },
                      { t: "int", n: 4 },
                      { t: "fid" },
                      { t: "fid" },
                      { t: "int", n: 4 },
                    ],
                  },
                },
                {
                  g: [
                    { sig: "DMDL", v: { t: "str" } },
                    { sig: "DMDT", v: { t: "raw" } },
                    {
                      sig: "DMDS",
                      v: {
                        t: "array",
                        e: {
                          t: "struct",
                          m: [{ t: "bytes", n: 0 }, { t: "fid" }, { t: "int", n: 4 }],
                        },
                        c: -1,
                        sorted: true,
                      },
                    },
                  ],
                },
                { sig: "DSTF", v: { t: "empty" } },
              ],
            },
          },
        ],
      },
      { sig: "YNAM", v: { t: "fid" } },
      { sig: "ZNAM", v: { t: "fid" } },
      { sig: "KSIZ", v: { t: "int", n: 4, p: "benign" }, p: "benign" },
      { sig: "KWDA", v: { t: "array", e: { t: "fid" }, c: 0, sorted: true } },
      {
        sig: "DATA",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "bytes", n: 2 },
            { t: "raw" },
            { t: "int", n: 4 },
            { t: "float", d: 6, scale: 1 },
          ],
        },
      },
      { sig: "INAM", v: { t: "fid" } },
      { sig: "CNAM", v: { t: "lstr" } },
    ],
    PARW: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "VMAD",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2, p: "ignore" },
            { t: "int", n: 2, p: "ignore" },
            {
              t: "array",
              e: {
                t: "struct",
                m: [
                  { t: "bytes", n: 0 },
                  { t: "int", n: 1 },
                  {
                    t: "array",
                    e: {
                      t: "struct",
                      m: [
                        { t: "bytes", n: 0 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "raw" },
                      ],
                    },
                    c: -2,
                    sorted: true,
                  },
                ],
              },
              c: -2,
              sorted: true,
            },
          ],
        },
      },
      { sig: "NAME", v: { t: "fid" } },
      { sig: "XEZN", v: { t: "fid" } },
      {
        g: [
          { sig: "XOWN", v: { t: "fid" } },
          { sig: "XRNK", v: { t: "int", n: 4 } },
        ],
      },
      { sig: "XHTW", v: { t: "float", d: 6, scale: 1 } },
      { sig: "XFVC", v: { t: "float", d: 6, scale: 1 } },
      {
        r: { sig: "XPWR", v: { t: "struct", m: [{ t: "fid" }, { t: "int", n: 4 }] } },
        sorted: true,
      },
      { r: { sig: "XLKR", v: { t: "struct", m: [{ t: "fid" }, { t: "fid" }] } }, sorted: true },
      {
        g: [
          { sig: "XAPD", v: { t: "int", n: 1 } },
          {
            r: {
              sig: "XAPR",
              v: { t: "struct", m: [{ t: "fid" }, { t: "float", d: 6, scale: 1 }] },
            },
            sorted: true,
          },
        ],
      },
      {
        sig: "XESP",
        v: {
          t: "struct",
          m: [{ t: "fid" }, { t: "int", n: 1 }, { t: "bytes", n: 3, p: "ignore" }],
        },
      },
      { sig: "XEMI", v: { t: "fid" } },
      { sig: "XMBR", v: { t: "fid" } },
      { sig: "XIS2", v: { t: "empty" } },
      { sig: "XLRT", v: { t: "array", e: { t: "fid" }, c: 0, sorted: false } },
      { sig: "XLRL", v: { t: "fid", p: "benignIfAdded" }, p: "benignIfAdded" },
      { sig: "XLOD", v: { t: "array", e: { t: "float", d: 6, scale: 1 }, c: 3, sorted: false } },
      { sig: "XSCL", v: { t: "float", d: 6, scale: 1 } },
      {
        sig: "DATA",
        v: {
          t: "struct",
          m: [
            {
              t: "struct",
              m: [
                { t: "float", d: 6, scale: 1 },
                { t: "float", d: 6, scale: 1 },
                { t: "float", d: 6, scale: 1 },
              ],
            },
            {
              t: "struct",
              m: [
                { t: "float", d: 4, scale: 57.29577951308232, angle: true },
                { t: "float", d: 4, scale: 57.29577951308232, angle: true },
                { t: "float", d: 4, scale: 57.29577951308232, angle: true },
              ],
            },
          ],
        },
      },
    ],
    PBAR: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "VMAD",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2, p: "ignore" },
            { t: "int", n: 2, p: "ignore" },
            {
              t: "array",
              e: {
                t: "struct",
                m: [
                  { t: "bytes", n: 0 },
                  { t: "int", n: 1 },
                  {
                    t: "array",
                    e: {
                      t: "struct",
                      m: [
                        { t: "bytes", n: 0 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "raw" },
                      ],
                    },
                    c: -2,
                    sorted: true,
                  },
                ],
              },
              c: -2,
              sorted: true,
            },
          ],
        },
      },
      { sig: "NAME", v: { t: "fid" } },
      { sig: "XEZN", v: { t: "fid" } },
      {
        g: [
          { sig: "XOWN", v: { t: "fid" } },
          { sig: "XRNK", v: { t: "int", n: 4 } },
        ],
      },
      { sig: "XHTW", v: { t: "float", d: 6, scale: 1 } },
      { sig: "XFVC", v: { t: "float", d: 6, scale: 1 } },
      {
        r: { sig: "XPWR", v: { t: "struct", m: [{ t: "fid" }, { t: "int", n: 4 }] } },
        sorted: true,
      },
      { r: { sig: "XLKR", v: { t: "struct", m: [{ t: "fid" }, { t: "fid" }] } }, sorted: true },
      {
        g: [
          { sig: "XAPD", v: { t: "int", n: 1 } },
          {
            r: {
              sig: "XAPR",
              v: { t: "struct", m: [{ t: "fid" }, { t: "float", d: 6, scale: 1 }] },
            },
            sorted: true,
          },
        ],
      },
      {
        sig: "XESP",
        v: {
          t: "struct",
          m: [{ t: "fid" }, { t: "int", n: 1 }, { t: "bytes", n: 3, p: "ignore" }],
        },
      },
      { sig: "XEMI", v: { t: "fid" } },
      { sig: "XMBR", v: { t: "fid" } },
      { sig: "XIS2", v: { t: "empty" } },
      { sig: "XLRT", v: { t: "array", e: { t: "fid" }, c: 0, sorted: false } },
      { sig: "XLRL", v: { t: "fid", p: "benignIfAdded" }, p: "benignIfAdded" },
      { sig: "XLOD", v: { t: "array", e: { t: "float", d: 6, scale: 1 }, c: 3, sorted: false } },
      { sig: "XSCL", v: { t: "float", d: 6, scale: 1 } },
      {
        sig: "DATA",
        v: {
          t: "struct",
          m: [
            {
              t: "struct",
              m: [
                { t: "float", d: 6, scale: 1 },
                { t: "float", d: 6, scale: 1 },
                { t: "float", d: 6, scale: 1 },
              ],
            },
            {
              t: "struct",
              m: [
                { t: "float", d: 4, scale: 57.29577951308232, angle: true },
                { t: "float", d: 4, scale: 57.29577951308232, angle: true },
                { t: "float", d: 4, scale: 57.29577951308232, angle: true },
              ],
            },
          ],
        },
      },
    ],
    PBEA: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "VMAD",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2, p: "ignore" },
            { t: "int", n: 2, p: "ignore" },
            {
              t: "array",
              e: {
                t: "struct",
                m: [
                  { t: "bytes", n: 0 },
                  { t: "int", n: 1 },
                  {
                    t: "array",
                    e: {
                      t: "struct",
                      m: [
                        { t: "bytes", n: 0 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "raw" },
                      ],
                    },
                    c: -2,
                    sorted: true,
                  },
                ],
              },
              c: -2,
              sorted: true,
            },
          ],
        },
      },
      { sig: "NAME", v: { t: "fid" } },
      { sig: "XEZN", v: { t: "fid" } },
      {
        g: [
          { sig: "XOWN", v: { t: "fid" } },
          { sig: "XRNK", v: { t: "int", n: 4 } },
        ],
      },
      { sig: "XHTW", v: { t: "float", d: 6, scale: 1 } },
      { sig: "XFVC", v: { t: "float", d: 6, scale: 1 } },
      {
        r: { sig: "XPWR", v: { t: "struct", m: [{ t: "fid" }, { t: "int", n: 4 }] } },
        sorted: true,
      },
      { r: { sig: "XLKR", v: { t: "struct", m: [{ t: "fid" }, { t: "fid" }] } }, sorted: true },
      {
        g: [
          { sig: "XAPD", v: { t: "int", n: 1 } },
          {
            r: {
              sig: "XAPR",
              v: { t: "struct", m: [{ t: "fid" }, { t: "float", d: 6, scale: 1 }] },
            },
            sorted: true,
          },
        ],
      },
      {
        sig: "XESP",
        v: {
          t: "struct",
          m: [{ t: "fid" }, { t: "int", n: 1 }, { t: "bytes", n: 3, p: "ignore" }],
        },
      },
      { sig: "XEMI", v: { t: "fid" } },
      { sig: "XMBR", v: { t: "fid" } },
      { sig: "XIS2", v: { t: "empty" } },
      { sig: "XLRT", v: { t: "array", e: { t: "fid" }, c: 0, sorted: false } },
      { sig: "XLRL", v: { t: "fid", p: "benignIfAdded" }, p: "benignIfAdded" },
      { sig: "XLOD", v: { t: "array", e: { t: "float", d: 6, scale: 1 }, c: 3, sorted: false } },
      { sig: "XSCL", v: { t: "float", d: 6, scale: 1 } },
      {
        sig: "DATA",
        v: {
          t: "struct",
          m: [
            {
              t: "struct",
              m: [
                { t: "float", d: 6, scale: 1 },
                { t: "float", d: 6, scale: 1 },
                { t: "float", d: 6, scale: 1 },
              ],
            },
            {
              t: "struct",
              m: [
                { t: "float", d: 4, scale: 57.29577951308232, angle: true },
                { t: "float", d: 4, scale: 57.29577951308232, angle: true },
                { t: "float", d: 4, scale: 57.29577951308232, angle: true },
              ],
            },
          ],
        },
      },
    ],
    PCON: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "VMAD",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2, p: "ignore" },
            { t: "int", n: 2, p: "ignore" },
            {
              t: "array",
              e: {
                t: "struct",
                m: [
                  { t: "bytes", n: 0 },
                  { t: "int", n: 1 },
                  {
                    t: "array",
                    e: {
                      t: "struct",
                      m: [
                        { t: "bytes", n: 0 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "raw" },
                      ],
                    },
                    c: -2,
                    sorted: true,
                  },
                ],
              },
              c: -2,
              sorted: true,
            },
          ],
        },
      },
      { sig: "NAME", v: { t: "fid" } },
      { sig: "XEZN", v: { t: "fid" } },
      {
        g: [
          { sig: "XOWN", v: { t: "fid" } },
          { sig: "XRNK", v: { t: "int", n: 4 } },
        ],
      },
      { sig: "XHTW", v: { t: "float", d: 6, scale: 1 } },
      { sig: "XFVC", v: { t: "float", d: 6, scale: 1 } },
      {
        r: { sig: "XPWR", v: { t: "struct", m: [{ t: "fid" }, { t: "int", n: 4 }] } },
        sorted: true,
      },
      { r: { sig: "XLKR", v: { t: "struct", m: [{ t: "fid" }, { t: "fid" }] } }, sorted: true },
      {
        g: [
          { sig: "XAPD", v: { t: "int", n: 1 } },
          {
            r: {
              sig: "XAPR",
              v: { t: "struct", m: [{ t: "fid" }, { t: "float", d: 6, scale: 1 }] },
            },
            sorted: true,
          },
        ],
      },
      {
        sig: "XESP",
        v: {
          t: "struct",
          m: [{ t: "fid" }, { t: "int", n: 1 }, { t: "bytes", n: 3, p: "ignore" }],
        },
      },
      { sig: "XEMI", v: { t: "fid" } },
      { sig: "XMBR", v: { t: "fid" } },
      { sig: "XIS2", v: { t: "empty" } },
      { sig: "XLRT", v: { t: "array", e: { t: "fid" }, c: 0, sorted: false } },
      { sig: "XLRL", v: { t: "fid", p: "benignIfAdded" }, p: "benignIfAdded" },
      { sig: "XLOD", v: { t: "array", e: { t: "float", d: 6, scale: 1 }, c: 3, sorted: false } },
      { sig: "XSCL", v: { t: "float", d: 6, scale: 1 } },
      {
        sig: "DATA",
        v: {
          t: "struct",
          m: [
            {
              t: "struct",
              m: [
                { t: "float", d: 6, scale: 1 },
                { t: "float", d: 6, scale: 1 },
                { t: "float", d: 6, scale: 1 },
              ],
            },
            {
              t: "struct",
              m: [
                { t: "float", d: 4, scale: 57.29577951308232, angle: true },
                { t: "float", d: 4, scale: 57.29577951308232, angle: true },
                { t: "float", d: 4, scale: 57.29577951308232, angle: true },
              ],
            },
          ],
        },
      },
    ],
    PFLA: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "VMAD",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2, p: "ignore" },
            { t: "int", n: 2, p: "ignore" },
            {
              t: "array",
              e: {
                t: "struct",
                m: [
                  { t: "bytes", n: 0 },
                  { t: "int", n: 1 },
                  {
                    t: "array",
                    e: {
                      t: "struct",
                      m: [
                        { t: "bytes", n: 0 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "raw" },
                      ],
                    },
                    c: -2,
                    sorted: true,
                  },
                ],
              },
              c: -2,
              sorted: true,
            },
          ],
        },
      },
      { sig: "NAME", v: { t: "fid" } },
      { sig: "XEZN", v: { t: "fid" } },
      {
        g: [
          { sig: "XOWN", v: { t: "fid" } },
          { sig: "XRNK", v: { t: "int", n: 4 } },
        ],
      },
      { sig: "XHTW", v: { t: "float", d: 6, scale: 1 } },
      { sig: "XFVC", v: { t: "float", d: 6, scale: 1 } },
      {
        r: { sig: "XPWR", v: { t: "struct", m: [{ t: "fid" }, { t: "int", n: 4 }] } },
        sorted: true,
      },
      { r: { sig: "XLKR", v: { t: "struct", m: [{ t: "fid" }, { t: "fid" }] } }, sorted: true },
      {
        g: [
          { sig: "XAPD", v: { t: "int", n: 1 } },
          {
            r: {
              sig: "XAPR",
              v: { t: "struct", m: [{ t: "fid" }, { t: "float", d: 6, scale: 1 }] },
            },
            sorted: true,
          },
        ],
      },
      {
        sig: "XESP",
        v: {
          t: "struct",
          m: [{ t: "fid" }, { t: "int", n: 1 }, { t: "bytes", n: 3, p: "ignore" }],
        },
      },
      { sig: "XEMI", v: { t: "fid" } },
      { sig: "XMBR", v: { t: "fid" } },
      { sig: "XIS2", v: { t: "empty" } },
      { sig: "XLRT", v: { t: "array", e: { t: "fid" }, c: 0, sorted: false } },
      { sig: "XLRL", v: { t: "fid", p: "benignIfAdded" }, p: "benignIfAdded" },
      { sig: "XLOD", v: { t: "array", e: { t: "float", d: 6, scale: 1 }, c: 3, sorted: false } },
      { sig: "XSCL", v: { t: "float", d: 6, scale: 1 } },
      {
        sig: "DATA",
        v: {
          t: "struct",
          m: [
            {
              t: "struct",
              m: [
                { t: "float", d: 6, scale: 1 },
                { t: "float", d: 6, scale: 1 },
                { t: "float", d: 6, scale: 1 },
              ],
            },
            {
              t: "struct",
              m: [
                { t: "float", d: 4, scale: 57.29577951308232, angle: true },
                { t: "float", d: 4, scale: 57.29577951308232, angle: true },
                { t: "float", d: 4, scale: 57.29577951308232, angle: true },
              ],
            },
          ],
        },
      },
    ],
    PGRE: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "VMAD",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2, p: "ignore" },
            { t: "int", n: 2, p: "ignore" },
            {
              t: "array",
              e: {
                t: "struct",
                m: [
                  { t: "bytes", n: 0 },
                  { t: "int", n: 1 },
                  {
                    t: "array",
                    e: {
                      t: "struct",
                      m: [
                        { t: "bytes", n: 0 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "raw" },
                      ],
                    },
                    c: -2,
                    sorted: true,
                  },
                ],
              },
              c: -2,
              sorted: true,
            },
          ],
        },
      },
      { sig: "NAME", v: { t: "fid" } },
      { sig: "XEZN", v: { t: "fid" } },
      {
        g: [
          { sig: "XOWN", v: { t: "fid" } },
          { sig: "XRNK", v: { t: "int", n: 4 } },
        ],
      },
      { sig: "XHTW", v: { t: "float", d: 6, scale: 1 } },
      { sig: "XFVC", v: { t: "float", d: 6, scale: 1 } },
      {
        r: { sig: "XPWR", v: { t: "struct", m: [{ t: "fid" }, { t: "int", n: 4 }] } },
        sorted: true,
      },
      { r: { sig: "XLKR", v: { t: "struct", m: [{ t: "fid" }, { t: "fid" }] } }, sorted: true },
      {
        g: [
          { sig: "XAPD", v: { t: "int", n: 1 } },
          {
            r: {
              sig: "XAPR",
              v: { t: "struct", m: [{ t: "fid" }, { t: "float", d: 6, scale: 1 }] },
            },
            sorted: true,
          },
        ],
      },
      {
        sig: "XESP",
        v: {
          t: "struct",
          m: [{ t: "fid" }, { t: "int", n: 1 }, { t: "bytes", n: 3, p: "ignore" }],
        },
      },
      { sig: "XEMI", v: { t: "fid" } },
      { sig: "XMBR", v: { t: "fid" } },
      { sig: "XIS2", v: { t: "empty" } },
      { sig: "XLRT", v: { t: "array", e: { t: "fid" }, c: 0, sorted: false } },
      { sig: "XLRL", v: { t: "fid", p: "benignIfAdded" }, p: "benignIfAdded" },
      { sig: "XLOD", v: { t: "array", e: { t: "float", d: 6, scale: 1 }, c: 3, sorted: false } },
      { sig: "XSCL", v: { t: "float", d: 6, scale: 1 } },
      {
        sig: "DATA",
        v: {
          t: "struct",
          m: [
            {
              t: "struct",
              m: [
                { t: "float", d: 6, scale: 1 },
                { t: "float", d: 6, scale: 1 },
                { t: "float", d: 6, scale: 1 },
              ],
            },
            {
              t: "struct",
              m: [
                { t: "float", d: 4, scale: 57.29577951308232, angle: true },
                { t: "float", d: 4, scale: 57.29577951308232, angle: true },
                { t: "float", d: 4, scale: 57.29577951308232, angle: true },
              ],
            },
          ],
        },
      },
    ],
    PHZD: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "VMAD",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2, p: "ignore" },
            { t: "int", n: 2, p: "ignore" },
            {
              t: "array",
              e: {
                t: "struct",
                m: [
                  { t: "bytes", n: 0 },
                  { t: "int", n: 1 },
                  {
                    t: "array",
                    e: {
                      t: "struct",
                      m: [
                        { t: "bytes", n: 0 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "raw" },
                      ],
                    },
                    c: -2,
                    sorted: true,
                  },
                ],
              },
              c: -2,
              sorted: true,
            },
          ],
        },
      },
      { sig: "NAME", v: { t: "fid" } },
      { sig: "XEZN", v: { t: "fid" } },
      {
        g: [
          { sig: "XOWN", v: { t: "fid" } },
          { sig: "XRNK", v: { t: "int", n: 4 } },
        ],
      },
      { sig: "XHTW", v: { t: "float", d: 6, scale: 1 } },
      { sig: "XFVC", v: { t: "float", d: 6, scale: 1 } },
      {
        r: { sig: "XPWR", v: { t: "struct", m: [{ t: "fid" }, { t: "int", n: 4 }] } },
        sorted: true,
      },
      { r: { sig: "XLKR", v: { t: "struct", m: [{ t: "fid" }, { t: "fid" }] } }, sorted: true },
      {
        g: [
          { sig: "XAPD", v: { t: "int", n: 1 } },
          {
            r: {
              sig: "XAPR",
              v: { t: "struct", m: [{ t: "fid" }, { t: "float", d: 6, scale: 1 }] },
            },
            sorted: true,
          },
        ],
      },
      {
        sig: "XESP",
        v: {
          t: "struct",
          m: [{ t: "fid" }, { t: "int", n: 1 }, { t: "bytes", n: 3, p: "ignore" }],
        },
      },
      { sig: "XEMI", v: { t: "fid" } },
      { sig: "XMBR", v: { t: "fid" } },
      { sig: "XIS2", v: { t: "empty" } },
      { sig: "XLRT", v: { t: "array", e: { t: "fid" }, c: 0, sorted: false } },
      { sig: "XLRL", v: { t: "fid", p: "benignIfAdded" }, p: "benignIfAdded" },
      { sig: "XLOD", v: { t: "array", e: { t: "float", d: 6, scale: 1 }, c: 3, sorted: false } },
      { sig: "XSCL", v: { t: "float", d: 6, scale: 1 } },
      {
        sig: "DATA",
        v: {
          t: "struct",
          m: [
            {
              t: "struct",
              m: [
                { t: "float", d: 6, scale: 1 },
                { t: "float", d: 6, scale: 1 },
                { t: "float", d: 6, scale: 1 },
              ],
            },
            {
              t: "struct",
              m: [
                { t: "float", d: 4, scale: 57.29577951308232, angle: true },
                { t: "float", d: 4, scale: 57.29577951308232, angle: true },
                { t: "float", d: 4, scale: 57.29577951308232, angle: true },
              ],
            },
          ],
        },
      },
    ],
    PMIS: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "VMAD",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2, p: "ignore" },
            { t: "int", n: 2, p: "ignore" },
            {
              t: "array",
              e: {
                t: "struct",
                m: [
                  { t: "bytes", n: 0 },
                  { t: "int", n: 1 },
                  {
                    t: "array",
                    e: {
                      t: "struct",
                      m: [
                        { t: "bytes", n: 0 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "raw" },
                      ],
                    },
                    c: -2,
                    sorted: true,
                  },
                ],
              },
              c: -2,
              sorted: true,
            },
          ],
        },
      },
      { sig: "NAME", v: { t: "fid" } },
      { sig: "XEZN", v: { t: "fid" } },
      {
        g: [
          { sig: "XOWN", v: { t: "fid" } },
          { sig: "XRNK", v: { t: "int", n: 4 } },
        ],
      },
      { sig: "XHTW", v: { t: "float", d: 6, scale: 1 } },
      { sig: "XFVC", v: { t: "float", d: 6, scale: 1 } },
      {
        r: { sig: "XPWR", v: { t: "struct", m: [{ t: "fid" }, { t: "int", n: 4 }] } },
        sorted: true,
      },
      { r: { sig: "XLKR", v: { t: "struct", m: [{ t: "fid" }, { t: "fid" }] } }, sorted: true },
      {
        g: [
          { sig: "XAPD", v: { t: "int", n: 1 } },
          {
            r: {
              sig: "XAPR",
              v: { t: "struct", m: [{ t: "fid" }, { t: "float", d: 6, scale: 1 }] },
            },
            sorted: true,
          },
        ],
      },
      {
        sig: "XESP",
        v: {
          t: "struct",
          m: [{ t: "fid" }, { t: "int", n: 1 }, { t: "bytes", n: 3, p: "ignore" }],
        },
      },
      { sig: "XEMI", v: { t: "fid" } },
      { sig: "XMBR", v: { t: "fid" } },
      { sig: "XIS2", v: { t: "empty" } },
      { sig: "XLRT", v: { t: "array", e: { t: "fid" }, c: 0, sorted: false } },
      { sig: "XLRL", v: { t: "fid", p: "benignIfAdded" }, p: "benignIfAdded" },
      { sig: "XLOD", v: { t: "array", e: { t: "float", d: 6, scale: 1 }, c: 3, sorted: false } },
      { sig: "XSCL", v: { t: "float", d: 6, scale: 1 } },
      {
        sig: "DATA",
        v: {
          t: "struct",
          m: [
            {
              t: "struct",
              m: [
                { t: "float", d: 6, scale: 1 },
                { t: "float", d: 6, scale: 1 },
                { t: "float", d: 6, scale: 1 },
              ],
            },
            {
              t: "struct",
              m: [
                { t: "float", d: 4, scale: 57.29577951308232, angle: true },
                { t: "float", d: 4, scale: 57.29577951308232, angle: true },
                { t: "float", d: 4, scale: 57.29577951308232, angle: true },
              ],
            },
          ],
        },
      },
    ],
    CELL: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      { sig: "FULL", v: { t: "lstr" } },
      { sig: "DATA", v: { t: "int", n: 2 } },
      {
        sig: "XCLC",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            { t: "int", n: 1 },
            { t: "bytes", n: 3, p: "ignore" },
          ],
        },
      },
      {
        sig: "XCLL",
        v: {
          t: "struct",
          m: [
            {
              t: "struct",
              m: [
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "bytes", n: 1 },
              ],
            },
            {
              t: "struct",
              m: [
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "bytes", n: 1 },
              ],
            },
            {
              t: "struct",
              m: [
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "bytes", n: 1 },
              ],
            },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            {
              t: "struct",
              m: [
                {
                  t: "struct",
                  m: [
                    {
                      t: "struct",
                      m: [
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "bytes", n: 1 },
                      ],
                    },
                    {
                      t: "struct",
                      m: [
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "bytes", n: 1 },
                      ],
                    },
                    {
                      t: "struct",
                      m: [
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "bytes", n: 1 },
                      ],
                    },
                    {
                      t: "struct",
                      m: [
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "bytes", n: 1 },
                      ],
                    },
                    {
                      t: "struct",
                      m: [
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "bytes", n: 1 },
                      ],
                    },
                    {
                      t: "struct",
                      m: [
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "bytes", n: 1 },
                      ],
                    },
                  ],
                },
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
                { t: "float", d: 6, scale: 1, p: "ignore" },
              ],
            },
            {
              t: "struct",
              m: [
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "bytes", n: 1 },
              ],
            },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "int", n: 4 },
          ],
        },
      },
      { sig: "TVDT", v: { t: "bytes", n: 0 } },
      {
        sig: "MHDT",
        v: {
          t: "struct",
          m: [
            { t: "float", d: 6, scale: 1 },
            { t: "array", e: { t: "bytes", n: 32 }, c: 32, sorted: false },
          ],
        },
      },
      { sig: "LTMP", v: { t: "fid" } },
      { sig: "LNAM", v: { t: "bytes", n: 0, p: "ignore" }, p: "ignore" },
      { sig: "XCLW", v: { t: "float", d: 6, scale: 1 } },
      { sig: "XNAM", v: { t: "str" } },
      { sig: "XCLR", v: { t: "array", e: { t: "fid" }, c: 0, sorted: true } },
      { sig: "XLCN", v: { t: "fid" } },
      { sig: "XWCN", v: { t: "int", n: 4, p: "benign" }, p: "benign" },
      { sig: "XWCS", v: { t: "int", n: 4, p: "benign" }, p: "benign" },
      {
        sig: "XWCU",
        v: {
          t: "array",
          e: {
            t: "struct",
            m: [
              {
                t: "struct",
                m: [
                  { t: "float", d: 6, scale: 1 },
                  { t: "float", d: 6, scale: 1 },
                  { t: "float", d: 6, scale: 1 },
                ],
              },
              { t: "bytes", n: 4 },
            ],
          },
          c: 0,
          sorted: false,
        },
      },
      { sig: "XCWT", v: { t: "fid" } },
      {
        g: [
          { sig: "XOWN", v: { t: "fid" } },
          { sig: "XRNK", v: { t: "int", n: 4 } },
        ],
      },
      { sig: "XILL", v: { t: "fid" } },
      { sig: "XWEM", v: { t: "str" } },
      { sig: "XCCM", v: { t: "fid" } },
      { sig: "XCAS", v: { t: "fid" } },
      { sig: "XEZN", v: { t: "fid" } },
      { sig: "XCMO", v: { t: "fid" } },
      { sig: "XCIM", v: { t: "fid" } },
    ],
    CLAS: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      { sig: "FULL", v: { t: "lstr" } },
      { sig: "DESC", v: { t: "lstr" } },
      {
        g: [
          { sig: "ICON", v: { t: "str" } },
          { sig: "MICO", v: { t: "str" } },
        ],
      },
      {
        sig: "DATA",
        v: {
          t: "struct",
          m: [
            { t: "bytes", n: 4 },
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "array", e: { t: "int", n: 1 }, c: 18, sorted: false },
            { t: "float", d: 6, scale: 1 },
            { t: "int", n: 4 },
            { t: "array", e: { t: "int", n: 1 }, c: 4, sorted: false },
          ],
        },
      },
    ],
    CLMT: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "WLST",
        v: {
          t: "array",
          e: { t: "struct", m: [{ t: "fid" }, { t: "int", n: 4 }, { t: "fid" }] },
          c: 0,
          sorted: true,
        },
      },
      { sig: "FNAM", v: { t: "str" } },
      { sig: "GNAM", v: { t: "str" } },
      {
        g: [
          { sig: "MODL", v: { t: "str" } },
          { sig: "MODT", v: { t: "raw" } },
          {
            sig: "MODS",
            v: {
              t: "array",
              e: { t: "struct", m: [{ t: "bytes", n: 0 }, { t: "fid" }, { t: "int", n: 4 }] },
              c: -1,
              sorted: true,
            },
          },
        ],
      },
      {
        sig: "TNAM",
        v: {
          t: "struct",
          m: [
            {
              t: "struct",
              m: [
                { t: "int", n: 1 },
                { t: "int", n: 1 },
              ],
            },
            {
              t: "struct",
              m: [
                { t: "int", n: 1 },
                { t: "int", n: 1 },
              ],
            },
            { t: "int", n: 1 },
            { t: "raw" },
          ],
        },
      },
    ],
    SPGD: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "DATA",
        v: {
          t: "struct",
          m: [
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            { t: "float", d: 6, scale: 1 },
          ],
        },
      },
      { sig: "ICON", v: { t: "str" } },
    ],
    RFCT: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      { sig: "DATA", v: { t: "struct", m: [{ t: "fid" }, { t: "fid" }, { t: "int", n: 4 }] } },
    ],
    CONT: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "VMAD",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2, p: "ignore" },
            { t: "int", n: 2, p: "ignore" },
            {
              t: "array",
              e: {
                t: "struct",
                m: [
                  { t: "bytes", n: 0 },
                  { t: "int", n: 1 },
                  {
                    t: "array",
                    e: {
                      t: "struct",
                      m: [
                        { t: "bytes", n: 0 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "raw" },
                      ],
                    },
                    c: -2,
                    sorted: true,
                  },
                ],
              },
              c: -2,
              sorted: true,
            },
          ],
        },
      },
      {
        sig: "OBND",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
          ],
        },
      },
      { sig: "FULL", v: { t: "lstr" } },
      {
        g: [
          { sig: "MODL", v: { t: "str" } },
          { sig: "MODT", v: { t: "raw" } },
          {
            sig: "MODS",
            v: {
              t: "array",
              e: { t: "struct", m: [{ t: "bytes", n: 0 }, { t: "fid" }, { t: "int", n: 4 }] },
              c: -1,
              sorted: true,
            },
          },
        ],
      },
      { sig: "COCT", v: { t: "int", n: 4, p: "benign" }, p: "benign" },
      {
        r: {
          g: [
            { sig: "CNTO", v: { t: "struct", m: [{ t: "fid" }, { t: "int", n: 4 }] } },
            {
              sig: "COED",
              v: { t: "struct", m: [{ t: "fid" }, { t: "raw" }, { t: "float", d: 6, scale: 1 }] },
            },
          ],
        },
        sorted: true,
      },
      {
        g: [
          {
            sig: "DEST",
            v: {
              t: "struct",
              m: [
                { t: "int", n: 4 },
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "bytes", n: 2 },
              ],
            },
          },
          {
            r: {
              g: [
                {
                  sig: "DSTD",
                  v: {
                    t: "struct",
                    m: [
                      { t: "int", n: 1 },
                      { t: "int", n: 1 },
                      { t: "int", n: 1 },
                      { t: "int", n: 1 },
                      { t: "int", n: 4 },
                      { t: "fid" },
                      { t: "fid" },
                      { t: "int", n: 4 },
                    ],
                  },
                },
                {
                  g: [
                    { sig: "DMDL", v: { t: "str" } },
                    { sig: "DMDT", v: { t: "raw" } },
                    {
                      sig: "DMDS",
                      v: {
                        t: "array",
                        e: {
                          t: "struct",
                          m: [{ t: "bytes", n: 0 }, { t: "fid" }, { t: "int", n: 4 }],
                        },
                        c: -1,
                        sorted: true,
                      },
                    },
                  ],
                },
                { sig: "DSTF", v: { t: "empty" } },
              ],
            },
          },
        ],
      },
      {
        sig: "DATA",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 1 },
            { t: "float", d: 6, scale: 1 },
          ],
        },
      },
      { sig: "SNAM", v: { t: "fid" } },
      { sig: "QNAM", v: { t: "fid" } },
    ],
    CSTY: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "CSGD",
        v: {
          t: "struct",
          m: [
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
          ],
        },
      },
      { sig: "CSMD", v: { t: "bytes", n: 0, p: "ignore" }, p: "ignore" },
      {
        sig: "CSME",
        v: {
          t: "struct",
          m: [
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
          ],
        },
      },
      {
        sig: "CSCR",
        v: {
          t: "struct",
          m: [
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
          ],
        },
      },
      { sig: "CSLR", v: { t: "struct", m: [{ t: "float", d: 6, scale: 1 }] } },
      {
        sig: "CSFL",
        v: {
          t: "struct",
          m: [
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
          ],
        },
      },
      { sig: "DATA", v: { t: "int", n: 4 } },
    ],
    DIAL: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      { sig: "FULL", v: { t: "lstr" } },
      { sig: "PNAM", v: { t: "float", d: 6, scale: 1 } },
      { sig: "BNAM", v: { t: "fid" } },
      { sig: "QNAM", v: { t: "fid" } },
      {
        sig: "DATA",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "int", n: 2, p: "ignore" },
          ],
        },
      },
      { sig: "SNAM", v: { t: "int", n: 4 } },
      { sig: "TIFC", v: { t: "int", n: 4, p: "ignore" }, p: "ignore" },
      {
        sig: "INOM",
        v: { t: "array", e: { t: "fid", p: "benign" }, c: 0, sorted: false, p: "benign" },
        p: "benign",
      },
      {
        sig: "INOA",
        v: { t: "array", e: { t: "fid", p: "benign" }, c: 0, sorted: false, p: "benign" },
        p: "benign",
      },
    ],
    DOOR: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "VMAD",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2, p: "ignore" },
            { t: "int", n: 2, p: "ignore" },
            {
              t: "array",
              e: {
                t: "struct",
                m: [
                  { t: "bytes", n: 0 },
                  { t: "int", n: 1 },
                  {
                    t: "array",
                    e: {
                      t: "struct",
                      m: [
                        { t: "bytes", n: 0 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "raw" },
                      ],
                    },
                    c: -2,
                    sorted: true,
                  },
                ],
              },
              c: -2,
              sorted: true,
            },
          ],
        },
      },
      {
        sig: "OBND",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
          ],
        },
      },
      { sig: "FULL", v: { t: "lstr" } },
      {
        g: [
          { sig: "MODL", v: { t: "str" } },
          { sig: "MODT", v: { t: "raw" } },
          {
            sig: "MODS",
            v: {
              t: "array",
              e: { t: "struct", m: [{ t: "bytes", n: 0 }, { t: "fid" }, { t: "int", n: 4 }] },
              c: -1,
              sorted: true,
            },
          },
        ],
      },
      {
        g: [
          {
            sig: "DEST",
            v: {
              t: "struct",
              m: [
                { t: "int", n: 4 },
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "bytes", n: 2 },
              ],
            },
          },
          {
            r: {
              g: [
                {
                  sig: "DSTD",
                  v: {
                    t: "struct",
                    m: [
                      { t: "int", n: 1 },
                      { t: "int", n: 1 },
                      { t: "int", n: 1 },
                      { t: "int", n: 1 },
                      { t: "int", n: 4 },
                      { t: "fid" },
                      { t: "fid" },
                      { t: "int", n: 4 },
                    ],
                  },
                },
                {
                  g: [
                    { sig: "DMDL", v: { t: "str" } },
                    { sig: "DMDT", v: { t: "raw" } },
                    {
                      sig: "DMDS",
                      v: {
                        t: "array",
                        e: {
                          t: "struct",
                          m: [{ t: "bytes", n: 0 }, { t: "fid" }, { t: "int", n: 4 }],
                        },
                        c: -1,
                        sorted: true,
                      },
                    },
                  ],
                },
                { sig: "DSTF", v: { t: "empty" } },
              ],
            },
          },
        ],
      },
      { sig: "SNAM", v: { t: "fid" } },
      { sig: "ANAM", v: { t: "fid" } },
      { sig: "BNAM", v: { t: "fid" } },
      { sig: "FNAM", v: { t: "int", n: 1 } },
      { r: { sig: "TNAM", v: { t: "fid" } }, sorted: true },
    ],
    EFSH: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      { sig: "ICON", v: { t: "str" } },
      { sig: "ICO2", v: { t: "str" } },
      { sig: "NAM7", v: { t: "str" } },
      { sig: "NAM8", v: { t: "str" } },
      { sig: "NAM9", v: { t: "str" } },
      {
        sig: "DATA",
        v: {
          t: "struct",
          m: [
            { t: "bytes", n: 4 },
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            {
              t: "struct",
              m: [
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "bytes", n: 1 },
              ],
            },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            {
              t: "struct",
              m: [
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "bytes", n: 1 },
              ],
            },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            {
              t: "struct",
              m: [
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "bytes", n: 1 },
              ],
            },
            {
              t: "struct",
              m: [
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "bytes", n: 1 },
              ],
            },
            {
              t: "struct",
              m: [
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "bytes", n: 1 },
              ],
            },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "fid" },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            {
              t: "struct",
              m: [
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "bytes", n: 1 },
              ],
            },
            { t: "float", d: 6, scale: 1 },
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "fid" },
            {
              t: "struct",
              m: [
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "bytes", n: 1 },
              ],
            },
            {
              t: "struct",
              m: [
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "bytes", n: 1 },
              ],
            },
            {
              t: "struct",
              m: [
                { t: "float", d: 6, scale: 1 },
                { t: "float", d: 6, scale: 1 },
                { t: "float", d: 6, scale: 1 },
                { t: "float", d: 6, scale: 1 },
                { t: "float", d: 6, scale: 1 },
                { t: "float", d: 6, scale: 1 },
              ],
            },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            {
              t: "struct",
              m: [
                { t: "int", n: 4 },
                { t: "int", n: 4 },
                { t: "int", n: 4 },
                { t: "int", n: 4 },
                { t: "int", n: 4 },
                { t: "int", n: 4 },
                { t: "int", n: 4 },
              ],
            },
            { t: "int", n: 4 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "int", n: 4 },
          ],
        },
      },
    ],
    ENCH: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "OBND",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
          ],
        },
      },
      { sig: "FULL", v: { t: "lstr" } },
      {
        sig: "ENIT",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            { t: "float", d: 6, scale: 1 },
            { t: "fid" },
            { t: "fid" },
          ],
        },
      },
      {
        r: {
          g: [
            { sig: "EFID", v: { t: "fid" } },
            {
              sig: "EFIT",
              v: {
                t: "struct",
                m: [
                  { t: "float", d: 6, scale: 1 },
                  { t: "int", n: 4 },
                  { t: "int", n: 4 },
                ],
              },
            },
            {
              r: {
                g: [
                  {
                    sig: "CTDA",
                    v: {
                      t: "struct",
                      m: [
                        { t: "int", n: 1 },
                        { t: "bytes", n: 3, p: "ignore" },
                        { t: "raw" },
                        { t: "int", n: 2 },
                        { t: "bytes", n: 2, p: "ignore" },
                        { t: "raw" },
                        { t: "raw" },
                        { t: "int", n: 4 },
                        { t: "raw" },
                        { t: "int", n: 4 },
                      ],
                    },
                  },
                  { sig: "CIS1", v: { t: "str" } },
                  { sig: "CIS2", v: { t: "str" } },
                ],
              },
            },
          ],
        },
      },
    ],
    EYES: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      { sig: "FULL", v: { t: "lstr" } },
      { sig: "ICON", v: { t: "str" } },
      { sig: "DATA", v: { t: "int", n: 1 } },
    ],
    FACT: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      { sig: "FULL", v: { t: "lstr" } },
      {
        r: { sig: "XNAM", v: { t: "struct", m: [{ t: "fid" }, { t: "int", n: 4 }, { t: "raw" }] } },
        sorted: true,
      },
      { sig: "DATA", v: { t: "struct", m: [{ t: "int", n: 4 }] } },
      { sig: "JAIL", v: { t: "fid" } },
      { sig: "WAIT", v: { t: "fid" } },
      { sig: "STOL", v: { t: "fid" } },
      { sig: "PLCN", v: { t: "fid" } },
      { sig: "CRGR", v: { t: "fid" } },
      { sig: "JOUT", v: { t: "fid" } },
      {
        sig: "CRVA",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "float", d: 6, scale: 1 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
          ],
        },
      },
      {
        r: {
          g: [
            { sig: "RNAM", v: { t: "int", n: 4 } },
            { sig: "MNAM", v: { t: "lstr" } },
            { sig: "FNAM", v: { t: "lstr" } },
            { sig: "INAM", v: { t: "str" } },
          ],
        },
        sorted: true,
      },
      { sig: "VEND", v: { t: "fid" } },
      { sig: "VENC", v: { t: "fid" } },
      {
        sig: "VENV",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "bytes", n: 2 },
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "bytes", n: 2 },
          ],
        },
      },
      {
        sig: "PLVD",
        v: { t: "struct", m: [{ t: "int", n: 4 }, { t: "raw" }, { t: "int", n: 4 }] },
      },
      { sig: "CITC", v: { t: "int", n: 4, p: "benign" }, p: "benign" },
      {
        r: {
          g: [
            {
              sig: "CTDA",
              v: {
                t: "struct",
                m: [
                  { t: "int", n: 1 },
                  { t: "bytes", n: 3, p: "ignore" },
                  { t: "raw" },
                  { t: "int", n: 2 },
                  { t: "bytes", n: 2, p: "ignore" },
                  { t: "raw" },
                  { t: "raw" },
                  { t: "int", n: 4 },
                  { t: "raw" },
                  { t: "int", n: 4 },
                ],
              },
            },
            { sig: "CIS1", v: { t: "str" } },
            { sig: "CIS2", v: { t: "str" } },
          ],
        },
      },
    ],
    FURN: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "VMAD",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2, p: "ignore" },
            { t: "int", n: 2, p: "ignore" },
            {
              t: "array",
              e: {
                t: "struct",
                m: [
                  { t: "bytes", n: 0 },
                  { t: "int", n: 1 },
                  {
                    t: "array",
                    e: {
                      t: "struct",
                      m: [
                        { t: "bytes", n: 0 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "raw" },
                      ],
                    },
                    c: -2,
                    sorted: true,
                  },
                ],
              },
              c: -2,
              sorted: true,
            },
          ],
        },
      },
      {
        sig: "OBND",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
          ],
        },
      },
      { sig: "FULL", v: { t: "lstr" } },
      {
        g: [
          { sig: "MODL", v: { t: "str" } },
          { sig: "MODT", v: { t: "raw" } },
          {
            sig: "MODS",
            v: {
              t: "array",
              e: { t: "struct", m: [{ t: "bytes", n: 0 }, { t: "fid" }, { t: "int", n: 4 }] },
              c: -1,
              sorted: true,
            },
          },
        ],
      },
      {
        g: [
          {
            sig: "DEST",
            v: {
              t: "struct",
              m: [
                { t: "int", n: 4 },
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "bytes", n: 2 },
              ],
            },
          },
          {
            r: {
              g: [
                {
                  sig: "DSTD",
                  v: {
                    t: "struct",
                    m: [
                      { t: "int", n: 1 },
                      { t: "int", n: 1 },
                      { t: "int", n: 1 },
                      { t: "int", n: 1 },
                      { t: "int", n: 4 },
                      { t: "fid" },
                      { t: "fid" },
                      { t: "int", n: 4 },
                    ],
                  },
                },
                {
                  g: [
                    { sig: "DMDL", v: { t: "str" } },
                    { sig: "DMDT", v: { t: "raw" } },
                    {
                      sig: "DMDS",
                      v: {
                        t: "array",
                        e: {
                          t: "struct",
                          m: [{ t: "bytes", n: 0 }, { t: "fid" }, { t: "int", n: 4 }],
                        },
                        c: -1,
                        sorted: true,
                      },
                    },
                  ],
                },
                { sig: "DSTF", v: { t: "empty" } },
              ],
            },
          },
        ],
      },
      { sig: "KSIZ", v: { t: "int", n: 4, p: "benign" }, p: "benign" },
      { sig: "KWDA", v: { t: "array", e: { t: "fid" }, c: 0, sorted: true } },
      { sig: "PNAM", v: { t: "bytes", n: 0 } },
      { sig: "FNAM", v: { t: "int", n: 2 } },
      { sig: "KNAM", v: { t: "fid" } },
      { sig: "MNAM", v: { t: "int", n: 4 } },
      {
        sig: "WBDT",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 1 },
            { t: "int", n: 1 },
          ],
        },
      },
      { sig: "NAM1", v: { t: "fid" } },
      {
        r: {
          g: [
            { sig: "ENAM", v: { t: "int", n: 4 } },
            {
              sig: "NAM0",
              v: {
                t: "struct",
                m: [
                  { t: "bytes", n: 2 },
                  { t: "int", n: 2 },
                ],
              },
            },
            { sig: "FNMK", v: { t: "fid" } },
          ],
        },
      },
      {
        r: {
          sig: "FNPR",
          v: {
            t: "struct",
            m: [
              { t: "int", n: 2 },
              { t: "int", n: 2 },
            ],
          },
        },
      },
      { sig: "XMRK", v: { t: "str" } },
    ],
    GLOB: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      { sig: "FNAM", v: { t: "int", n: 1 } },
      { sig: "FLTV", v: { t: "float", d: 6, scale: 1 } },
    ],
    GMST: [
      { sig: "EDID", v: { t: "str" } },
      { sig: "DATA", v: { t: "raw" } },
    ],
    KYWD: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "CNAM",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "int", n: 1 },
          ],
        },
      },
    ],
    LCRT: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "CNAM",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "int", n: 1 },
          ],
        },
      },
    ],
    AACT: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "CNAM",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "int", n: 1 },
          ],
        },
      },
    ],
    TXST: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "OBND",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
          ],
        },
      },
      {
        g: [
          { sig: "TX00", v: { t: "str" } },
          { sig: "TX01", v: { t: "str" } },
          { sig: "TX02", v: { t: "str" } },
          { sig: "TX03", v: { t: "str" } },
          { sig: "TX04", v: { t: "str" } },
          { sig: "TX05", v: { t: "str" } },
          { sig: "TX06", v: { t: "str" } },
          { sig: "TX07", v: { t: "str" } },
        ],
      },
      {
        sig: "DODT",
        v: {
          t: "struct",
          m: [
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            {
              t: "struct",
              m: [
                { t: "float", d: 6, scale: 1 },
                { t: "int", n: 1 },
              ],
            },
            { t: "int", n: 1 },
            { t: "bytes", n: 2 },
            {
              t: "struct",
              m: [
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "bytes", n: 1 },
              ],
            },
          ],
        },
      },
      { sig: "DNAM", v: { t: "int", n: 2 } },
    ],
    HDPT: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      { sig: "FULL", v: { t: "lstr" } },
      {
        g: [
          { sig: "MODL", v: { t: "str" } },
          { sig: "MODT", v: { t: "raw" } },
          {
            sig: "MODS",
            v: {
              t: "array",
              e: { t: "struct", m: [{ t: "bytes", n: 0 }, { t: "fid" }, { t: "int", n: 4 }] },
              c: -1,
              sorted: true,
            },
          },
        ],
      },
      { sig: "DATA", v: { t: "int", n: 1 } },
      { sig: "PNAM", v: { t: "int", n: 4 } },
      { r: { sig: "HNAM", v: { t: "fid" } }, sorted: true },
      {
        r: {
          g: [
            { sig: "NAM0", v: { t: "int", n: 4 } },
            { sig: "NAM1", v: { t: "str" } },
          ],
        },
      },
      { sig: "TNAM", v: { t: "fid" } },
      { sig: "CNAM", v: { t: "fid" } },
      { sig: "RNAM", v: { t: "fid" } },
    ],
    ASPC: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "OBND",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
          ],
        },
      },
      { sig: "SNAM", v: { t: "fid" } },
      { sig: "RDAT", v: { t: "fid" } },
      { sig: "BNAM", v: { t: "fid" } },
    ],
    MSTT: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "OBND",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
          ],
        },
      },
      { sig: "FULL", v: { t: "lstr" } },
      {
        g: [
          { sig: "MODL", v: { t: "str" } },
          { sig: "MODT", v: { t: "raw" } },
          {
            sig: "MODS",
            v: {
              t: "array",
              e: { t: "struct", m: [{ t: "bytes", n: 0 }, { t: "fid" }, { t: "int", n: 4 }] },
              c: -1,
              sorted: true,
            },
          },
        ],
      },
      {
        g: [
          {
            sig: "DEST",
            v: {
              t: "struct",
              m: [
                { t: "int", n: 4 },
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "bytes", n: 2 },
              ],
            },
          },
          {
            r: {
              g: [
                {
                  sig: "DSTD",
                  v: {
                    t: "struct",
                    m: [
                      { t: "int", n: 1 },
                      { t: "int", n: 1 },
                      { t: "int", n: 1 },
                      { t: "int", n: 1 },
                      { t: "int", n: 4 },
                      { t: "fid" },
                      { t: "fid" },
                      { t: "int", n: 4 },
                    ],
                  },
                },
                {
                  g: [
                    { sig: "DMDL", v: { t: "str" } },
                    { sig: "DMDT", v: { t: "raw" } },
                    {
                      sig: "DMDS",
                      v: {
                        t: "array",
                        e: {
                          t: "struct",
                          m: [{ t: "bytes", n: 0 }, { t: "fid" }, { t: "int", n: 4 }],
                        },
                        c: -1,
                        sorted: true,
                      },
                    },
                  ],
                },
                { sig: "DSTF", v: { t: "empty" } },
              ],
            },
          },
        ],
      },
      { sig: "DATA", v: { t: "int", n: 1 } },
      { sig: "SNAM", v: { t: "fid" } },
    ],
    IDLM: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "OBND",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
          ],
        },
      },
      { sig: "IDLF", v: { t: "int", n: 1 } },
      { sig: "IDLC", v: { t: "int", n: 1, p: "benign" }, p: "benign" },
      { sig: "IDLT", v: { t: "float", d: 6, scale: 1 } },
      { sig: "IDLA", v: { t: "array", e: { t: "fid" }, c: 0, sorted: false } },
      {
        g: [
          { sig: "MODL", v: { t: "str" } },
          { sig: "MODT", v: { t: "raw" } },
          {
            sig: "MODS",
            v: {
              t: "array",
              e: { t: "struct", m: [{ t: "bytes", n: 0 }, { t: "fid" }, { t: "int", n: 4 }] },
              c: -1,
              sorted: true,
            },
          },
        ],
      },
    ],
    PROJ: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "OBND",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
          ],
        },
      },
      { sig: "FULL", v: { t: "lstr" } },
      {
        g: [
          { sig: "MODL", v: { t: "str" } },
          { sig: "MODT", v: { t: "raw" } },
          {
            sig: "MODS",
            v: {
              t: "array",
              e: { t: "struct", m: [{ t: "bytes", n: 0 }, { t: "fid" }, { t: "int", n: 4 }] },
              c: -1,
              sorted: true,
            },
          },
        ],
      },
      {
        g: [
          {
            sig: "DEST",
            v: {
              t: "struct",
              m: [
                { t: "int", n: 4 },
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "bytes", n: 2 },
              ],
            },
          },
          {
            r: {
              g: [
                {
                  sig: "DSTD",
                  v: {
                    t: "struct",
                    m: [
                      { t: "int", n: 1 },
                      { t: "int", n: 1 },
                      { t: "int", n: 1 },
                      { t: "int", n: 1 },
                      { t: "int", n: 4 },
                      { t: "fid" },
                      { t: "fid" },
                      { t: "int", n: 4 },
                    ],
                  },
                },
                {
                  g: [
                    { sig: "DMDL", v: { t: "str" } },
                    { sig: "DMDT", v: { t: "raw" } },
                    {
                      sig: "DMDS",
                      v: {
                        t: "array",
                        e: {
                          t: "struct",
                          m: [{ t: "bytes", n: 0 }, { t: "fid" }, { t: "int", n: 4 }],
                        },
                        c: -1,
                        sorted: true,
                      },
                    },
                  ],
                },
                { sig: "DSTF", v: { t: "empty" } },
              ],
            },
          },
        ],
      },
      {
        sig: "DATA",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "fid" },
            { t: "fid" },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "fid" },
            { t: "fid" },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "fid" },
            { t: "fid" },
            { t: "fid" },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "fid" },
            { t: "fid" },
          ],
        },
      },
      {
        g: [
          { sig: "NAM1", v: { t: "str" } },
          { sig: "NAM2", v: { t: "raw" } },
        ],
      },
      { sig: "VNAM", v: { t: "int", n: 4 } },
    ],
    HAZD: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "OBND",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
          ],
        },
      },
      { sig: "FULL", v: { t: "lstr" } },
      {
        g: [
          { sig: "MODL", v: { t: "str" } },
          { sig: "MODT", v: { t: "raw" } },
          {
            sig: "MODS",
            v: {
              t: "array",
              e: { t: "struct", m: [{ t: "bytes", n: 0 }, { t: "fid" }, { t: "int", n: 4 }] },
              c: -1,
              sorted: true,
            },
          },
        ],
      },
      { sig: "MNAM", v: { t: "fid" } },
      {
        sig: "DATA",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 4 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "int", n: 4 },
            { t: "fid" },
            { t: "fid" },
            { t: "fid" },
            { t: "fid" },
          ],
        },
      },
    ],
    SLGM: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "OBND",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
          ],
        },
      },
      { sig: "FULL", v: { t: "lstr" } },
      {
        g: [
          { sig: "MODL", v: { t: "str" } },
          { sig: "MODT", v: { t: "raw" } },
          {
            sig: "MODS",
            v: {
              t: "array",
              e: { t: "struct", m: [{ t: "bytes", n: 0 }, { t: "fid" }, { t: "int", n: 4 }] },
              c: -1,
              sorted: true,
            },
          },
        ],
      },
      {
        g: [
          { sig: "ICON", v: { t: "str" } },
          { sig: "MICO", v: { t: "str" } },
        ],
      },
      {
        g: [
          {
            sig: "DEST",
            v: {
              t: "struct",
              m: [
                { t: "int", n: 4 },
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "bytes", n: 2 },
              ],
            },
          },
          {
            r: {
              g: [
                {
                  sig: "DSTD",
                  v: {
                    t: "struct",
                    m: [
                      { t: "int", n: 1 },
                      { t: "int", n: 1 },
                      { t: "int", n: 1 },
                      { t: "int", n: 1 },
                      { t: "int", n: 4 },
                      { t: "fid" },
                      { t: "fid" },
                      { t: "int", n: 4 },
                    ],
                  },
                },
                {
                  g: [
                    { sig: "DMDL", v: { t: "str" } },
                    { sig: "DMDT", v: { t: "raw" } },
                    {
                      sig: "DMDS",
                      v: {
                        t: "array",
                        e: {
                          t: "struct",
                          m: [{ t: "bytes", n: 0 }, { t: "fid" }, { t: "int", n: 4 }],
                        },
                        c: -1,
                        sorted: true,
                      },
                    },
                  ],
                },
                { sig: "DSTF", v: { t: "empty" } },
              ],
            },
          },
        ],
      },
      { sig: "YNAM", v: { t: "fid" } },
      { sig: "ZNAM", v: { t: "fid" } },
      { sig: "KSIZ", v: { t: "int", n: 4, p: "benign" }, p: "benign" },
      { sig: "KWDA", v: { t: "array", e: { t: "fid" }, c: 0, sorted: true } },
      {
        sig: "DATA",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 4 },
            { t: "float", d: 6, scale: 1 },
          ],
        },
      },
      { sig: "SOUL", v: { t: "int", n: 1 } },
      { sig: "SLCP", v: { t: "int", n: 1 } },
      { sig: "NAM0", v: { t: "fid" } },
    ],
    NAVM: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "NVNM",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 4 },
            { t: "struct", m: [{ t: "int", n: 4 }, { t: "fid" }, { t: "raw" }] },
            {
              t: "array",
              e: {
                t: "struct",
                m: [
                  { t: "float", d: 6, scale: 1 },
                  { t: "float", d: 6, scale: 1 },
                  { t: "float", d: 6, scale: 1 },
                ],
              },
              c: -1,
              sorted: false,
            },
            {
              t: "array",
              e: {
                t: "struct",
                m: [
                  { t: "int", n: 2 },
                  { t: "int", n: 2 },
                  { t: "int", n: 2 },
                  { t: "int", n: 2 },
                  { t: "int", n: 2 },
                  { t: "int", n: 2 },
                  { t: "int", n: 2 },
                  { t: "int", n: 2 },
                ],
              },
              c: -1,
              sorted: false,
            },
            {
              t: "array",
              e: {
                t: "struct",
                m: [
                  { t: "int", n: 4, p: "ignore" },
                  { t: "fid", p: "ignore" },
                  { t: "int", n: 2, p: "ignore" },
                ],
                p: "ignore",
              },
              c: -1,
              sorted: false,
              p: "ignore",
            },
            {
              t: "array",
              e: { t: "struct", m: [{ t: "int", n: 2 }, { t: "int", n: 4 }, { t: "fid" }] },
              c: -1,
              sorted: true,
            },
            { t: "array", e: { t: "int", n: 2 }, c: -1, sorted: false },
            { t: "int", n: 4 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            {
              t: "array",
              e: { t: "array", e: { t: "int", n: 2 }, c: -1, sorted: false },
              c: 0,
              sorted: false,
            },
          ],
        },
      },
      { sig: "ONAM", v: { t: "array", e: { t: "fid" }, c: 0, sorted: false } },
      { sig: "PNAM", v: { t: "array", e: { t: "int", n: 2 }, c: 0, sorted: false } },
      { sig: "NNAM", v: { t: "array", e: { t: "int", n: 2 }, c: 0, sorted: false } },
    ],
    NAVI: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      { sig: "NVER", v: { t: "int", n: 4 } },
      {
        r: {
          sig: "NVMI",
          v: {
            t: "struct",
            m: [
              { t: "fid" },
              { t: "int", n: 4 },
              { t: "float", d: 6, scale: 1 },
              { t: "float", d: 6, scale: 1 },
              { t: "float", d: 6, scale: 1 },
              { t: "bytes", n: 4 },
              { t: "array", e: { t: "fid" }, c: -1, sorted: true },
              { t: "array", e: { t: "fid" }, c: -1, sorted: true },
              {
                t: "array",
                e: { t: "struct", m: [{ t: "int", n: 4 }, { t: "fid" }] },
                c: -1,
                sorted: true,
              },
              { t: "int", n: 1 },
              { t: "raw" },
              { t: "struct", m: [{ t: "int", n: 4 }, { t: "fid" }, { t: "raw" }] },
            ],
          },
        },
        sorted: true,
      },
      {
        sig: "NVPP",
        v: {
          t: "struct",
          m: [
            {
              t: "array",
              e: { t: "array", e: { t: "fid" }, c: -1, sorted: false },
              c: -1,
              sorted: false,
            },
            {
              t: "array",
              e: { t: "struct", m: [{ t: "fid" }, { t: "int", n: 4 }] },
              c: -1,
              sorted: true,
            },
          ],
        },
      },
      { sig: "NVSI", v: { t: "array", e: { t: "fid" }, c: 0, sorted: true } },
    ],
    EXPL: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "VMAD",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2, p: "ignore" },
            { t: "int", n: 2, p: "ignore" },
            {
              t: "array",
              e: {
                t: "struct",
                m: [
                  { t: "bytes", n: 0 },
                  { t: "int", n: 1 },
                  {
                    t: "array",
                    e: {
                      t: "struct",
                      m: [
                        { t: "bytes", n: 0 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "raw" },
                      ],
                    },
                    c: -2,
                    sorted: true,
                  },
                ],
              },
              c: -2,
              sorted: true,
            },
          ],
        },
      },
      {
        sig: "OBND",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
          ],
        },
      },
      { sig: "FULL", v: { t: "lstr" } },
      {
        g: [
          { sig: "MODL", v: { t: "str" } },
          { sig: "MODT", v: { t: "raw" } },
          {
            sig: "MODS",
            v: {
              t: "array",
              e: { t: "struct", m: [{ t: "bytes", n: 0 }, { t: "fid" }, { t: "int", n: 4 }] },
              c: -1,
              sorted: true,
            },
          },
        ],
      },
      { sig: "EITM", v: { t: "fid" } },
      { sig: "MNAM", v: { t: "fid" } },
      {
        sig: "DATA",
        v: {
          t: "struct",
          m: [
            { t: "fid" },
            { t: "fid" },
            { t: "fid" },
            { t: "fid" },
            { t: "fid" },
            { t: "fid" },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "int", n: 4 },
            { t: "int", n: 4 },
          ],
        },
      },
    ],
    DEBR: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        r: {
          g: [
            {
              sig: "DATA",
              v: { t: "struct", m: [{ t: "int", n: 1 }, { t: "str" }, { t: "int", n: 1 }] },
            },
            { sig: "MODT", v: { t: "raw" } },
          ],
        },
      },
    ],
    IMGS: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      { sig: "ENAM", v: { t: "raw" } },
      {
        sig: "HNAM",
        v: {
          t: "struct",
          m: [
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
          ],
        },
      },
      {
        sig: "CNAM",
        v: {
          t: "struct",
          m: [
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
          ],
        },
      },
      {
        sig: "TNAM",
        v: {
          t: "struct",
          m: [
            { t: "float", d: 6, scale: 1 },
            {
              t: "struct",
              m: [
                { t: "float", d: 0, scale: 255 },
                { t: "float", d: 0, scale: 255 },
                { t: "float", d: 0, scale: 255 },
              ],
            },
          ],
        },
      },
      {
        sig: "DNAM",
        v: {
          t: "struct",
          m: [
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "bytes", n: 2 },
            { t: "int", n: 2 },
          ],
        },
      },
    ],
    IMAD: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "DNAM",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 4 },
            { t: "float", d: 6, scale: 1 },
            {
              t: "struct",
              m: [
                { t: "int", n: 4 },
                { t: "int", n: 4 },
                { t: "int", n: 4 },
                { t: "int", n: 4 },
                { t: "int", n: 4 },
                { t: "int", n: 4 },
                { t: "int", n: 4 },
                { t: "int", n: 4 },
                { t: "int", n: 4 },
                { t: "int", n: 4 },
                { t: "int", n: 4 },
                { t: "int", n: 4 },
                { t: "int", n: 4 },
                { t: "int", n: 4 },
                { t: "int", n: 4 },
                { t: "int", n: 4 },
              ],
            },
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            {
              t: "struct",
              m: [
                { t: "int", n: 4 },
                { t: "int", n: 4 },
                { t: "int", n: 4 },
                { t: "int", n: 4 },
                { t: "int", n: 4 },
                { t: "int", n: 4 },
              ],
            },
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "int", n: 2 },
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            { t: "int", n: 4 },
          ],
        },
      },
      {
        sig: "BNAM",
        v: {
          t: "array",
          e: {
            t: "struct",
            m: [
              { t: "float", d: 6, scale: 1 },
              { t: "float", d: 6, scale: 1 },
            ],
          },
          c: 0,
          sorted: false,
        },
      },
      {
        sig: "VNAM",
        v: {
          t: "array",
          e: {
            t: "struct",
            m: [
              { t: "float", d: 6, scale: 1 },
              { t: "float", d: 6, scale: 1 },
            ],
          },
          c: 0,
          sorted: false,
        },
      },
      {
        sig: "TNAM",
        v: {
          t: "array",
          e: {
            t: "struct",
            m: [
              { t: "float", d: 6, scale: 1 },
              {
                t: "struct",
                m: [
                  { t: "float", d: 0, scale: 255 },
                  { t: "float", d: 0, scale: 255 },
                  { t: "float", d: 0, scale: 255 },
                  { t: "float", d: 0, scale: 255 },
                ],
              },
            ],
          },
          c: 0,
          sorted: false,
        },
      },
      {
        sig: "NAM3",
        v: {
          t: "array",
          e: {
            t: "struct",
            m: [
              { t: "float", d: 6, scale: 1 },
              {
                t: "struct",
                m: [
                  { t: "float", d: 0, scale: 255 },
                  { t: "float", d: 0, scale: 255 },
                  { t: "float", d: 0, scale: 255 },
                  { t: "float", d: 0, scale: 255 },
                ],
              },
            ],
          },
          c: 0,
          sorted: false,
        },
      },
      {
        g: [
          {
            sig: "RNAM",
            v: {
              t: "array",
              e: {
                t: "struct",
                m: [
                  { t: "float", d: 6, scale: 1 },
                  { t: "float", d: 6, scale: 1 },
                ],
              },
              c: 0,
              sorted: false,
            },
          },
          {
            sig: "SNAM",
            v: {
              t: "array",
              e: {
                t: "struct",
                m: [
                  { t: "float", d: 6, scale: 1 },
                  { t: "float", d: 6, scale: 1 },
                ],
              },
              c: 0,
              sorted: false,
            },
          },
          {
            sig: "UNAM",
            v: {
              t: "array",
              e: {
                t: "struct",
                m: [
                  { t: "float", d: 6, scale: 1 },
                  { t: "float", d: 6, scale: 1 },
                ],
              },
              c: 0,
              sorted: false,
            },
          },
          {
            sig: "NAM1",
            v: {
              t: "array",
              e: {
                t: "struct",
                m: [
                  { t: "float", d: 6, scale: 1 },
                  { t: "float", d: 6, scale: 1 },
                ],
              },
              c: 0,
              sorted: false,
            },
          },
          {
            sig: "NAM2",
            v: {
              t: "array",
              e: {
                t: "struct",
                m: [
                  { t: "float", d: 6, scale: 1 },
                  { t: "float", d: 6, scale: 1 },
                ],
              },
              c: 0,
              sorted: false,
            },
          },
        ],
      },
      {
        g: [
          {
            sig: "WNAM",
            v: {
              t: "array",
              e: {
                t: "struct",
                m: [
                  { t: "float", d: 6, scale: 1 },
                  { t: "float", d: 6, scale: 1 },
                ],
              },
              c: 0,
              sorted: false,
            },
          },
          {
            sig: "XNAM",
            v: {
              t: "array",
              e: {
                t: "struct",
                m: [
                  { t: "float", d: 6, scale: 1 },
                  { t: "float", d: 6, scale: 1 },
                ],
              },
              c: 0,
              sorted: false,
            },
          },
          {
            sig: "YNAM",
            v: {
              t: "array",
              e: {
                t: "struct",
                m: [
                  { t: "float", d: 6, scale: 1 },
                  { t: "float", d: 6, scale: 1 },
                ],
              },
              c: 0,
              sorted: false,
            },
          },
        ],
      },
      {
        sig: "NAM4",
        v: {
          t: "array",
          e: {
            t: "struct",
            m: [
              { t: "float", d: 6, scale: 1 },
              { t: "float", d: 6, scale: 1 },
            ],
          },
          c: 0,
          sorted: false,
        },
      },
      {
        g: [{ g: [] }, { g: [] }, { g: [] }, { g: [] }, { g: [] }, { g: [] }, { g: [] }, { g: [] }],
      },
      { g: [{ g: [] }, { g: [] }, { g: [] }, { g: [] }] },
    ],
    FLST: [
      { sig: "EDID", v: { t: "str", p: "benign" }, p: "benign" },
      { r: { sig: "LNAM", v: { t: "fid" } }, sorted: true },
    ],
    PERK: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "VMAD",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2, p: "ignore" },
            { t: "int", n: 2, p: "ignore" },
            {
              t: "array",
              e: {
                t: "struct",
                m: [
                  { t: "bytes", n: 0 },
                  { t: "int", n: 1 },
                  {
                    t: "array",
                    e: {
                      t: "struct",
                      m: [
                        { t: "bytes", n: 0 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "raw" },
                      ],
                    },
                    c: -2,
                    sorted: true,
                  },
                ],
              },
              c: -2,
              sorted: true,
            },
            {
              t: "struct",
              m: [
                { t: "int", n: 1 },
                { t: "bytes", n: 0 },
                {
                  t: "array",
                  e: {
                    t: "struct",
                    m: [
                      { t: "int", n: 2 },
                      { t: "int", n: 2 },
                      { t: "int", n: 1 },
                      { t: "bytes", n: 0 },
                      { t: "bytes", n: 0 },
                    ],
                  },
                  c: -2,
                  sorted: true,
                },
              ],
            },
          ],
        },
      },
      { sig: "FULL", v: { t: "lstr" } },
      { sig: "DESC", v: { t: "lstr" } },
      {
        g: [
          { sig: "ICON", v: { t: "str" } },
          { sig: "MICO", v: { t: "str" } },
        ],
      },
      {
        r: {
          g: [
            {
              sig: "CTDA",
              v: {
                t: "struct",
                m: [
                  { t: "int", n: 1 },
                  { t: "bytes", n: 3, p: "ignore" },
                  { t: "raw" },
                  { t: "int", n: 2 },
                  { t: "bytes", n: 2, p: "ignore" },
                  { t: "raw" },
                  { t: "raw" },
                  { t: "int", n: 4 },
                  { t: "raw" },
                  { t: "int", n: 4 },
                ],
              },
            },
            { sig: "CIS1", v: { t: "str" } },
            { sig: "CIS2", v: { t: "str" } },
          ],
        },
      },
      {
        sig: "DATA",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "int", n: 1 },
          ],
        },
      },
      { sig: "NNAM", v: { t: "fid" } },
      {
        r: {
          g: [
            {
              sig: "PRKE",
              v: {
                t: "struct",
                m: [
                  { t: "int", n: 1 },
                  { t: "int", n: 1 },
                  { t: "int", n: 1 },
                ],
              },
            },
            { sig: "DATA", v: { t: "raw" } },
            {
              r: {
                g: [
                  { sig: "PRKC", v: { t: "int", n: 1 } },
                  {
                    r: {
                      g: [
                        {
                          sig: "CTDA",
                          v: {
                            t: "struct",
                            m: [
                              { t: "int", n: 1 },
                              { t: "bytes", n: 3, p: "ignore" },
                              { t: "raw" },
                              { t: "int", n: 2 },
                              { t: "bytes", n: 2, p: "ignore" },
                              { t: "raw" },
                              { t: "raw" },
                              { t: "int", n: 4 },
                              { t: "raw" },
                              { t: "int", n: 4 },
                            ],
                          },
                        },
                        { sig: "CIS1", v: { t: "str" } },
                        { sig: "CIS2", v: { t: "str" } },
                      ],
                    },
                  },
                ],
              },
              sorted: true,
            },
            {
              g: [
                { sig: "EPFT", v: { t: "int", n: 1 } },
                { sig: "EPF2", v: { t: "lstr" } },
                {
                  sig: "EPF3",
                  v: {
                    t: "struct",
                    m: [
                      { t: "int", n: 2 },
                      { t: "int", n: 2 },
                    ],
                  },
                },
                { sig: "EPFD", v: { t: "raw" } },
              ],
            },
            { sig: "PRKF", v: { t: "empty", p: "ignore" }, p: "ignore" },
          ],
        },
        sorted: true,
      },
    ],
    BPTD: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        g: [
          { sig: "MODL", v: { t: "str" } },
          { sig: "MODT", v: { t: "raw" } },
          {
            sig: "MODS",
            v: {
              t: "array",
              e: { t: "struct", m: [{ t: "bytes", n: 0 }, { t: "fid" }, { t: "int", n: 4 }] },
              c: -1,
              sorted: true,
            },
          },
        ],
      },
      {
        r: {
          g: [
            { sig: "BPTN", v: { t: "lstr" } },
            { sig: "PNAM", v: { t: "str" } },
            { sig: "BPNN", v: { t: "str" } },
            { sig: "BPNT", v: { t: "str" } },
            { sig: "BPNI", v: { t: "str" } },
            {
              sig: "BPND",
              v: {
                t: "struct",
                m: [
                  { t: "float", d: 6, scale: 1 },
                  { t: "int", n: 1 },
                  { t: "int", n: 1 },
                  { t: "int", n: 1 },
                  { t: "int", n: 1 },
                  { t: "int", n: 1 },
                  { t: "int", n: 1 },
                  { t: "int", n: 2 },
                  { t: "fid" },
                  { t: "fid" },
                  { t: "float", d: 6, scale: 1 },
                  { t: "float", d: 6, scale: 1 },
                  { t: "int", n: 4 },
                  { t: "fid" },
                  { t: "fid" },
                  { t: "float", d: 6, scale: 1 },
                  {
                    t: "struct",
                    m: [
                      {
                        t: "struct",
                        m: [
                          { t: "float", d: 6, scale: 1 },
                          { t: "float", d: 6, scale: 1 },
                          { t: "float", d: 6, scale: 1 },
                        ],
                      },
                      {
                        t: "struct",
                        m: [
                          { t: "float", d: 4, scale: 57.29577951308232, angle: true },
                          { t: "float", d: 4, scale: 57.29577951308232, angle: true },
                          { t: "float", d: 4, scale: 57.29577951308232, angle: true },
                        ],
                      },
                    ],
                  },
                  { t: "fid" },
                  { t: "fid" },
                  { t: "int", n: 1 },
                  { t: "int", n: 1 },
                  { t: "bytes", n: 2 },
                  { t: "float", d: 6, scale: 1 },
                ],
              },
            },
            { sig: "NAM1", v: { t: "str" } },
            { sig: "NAM4", v: { t: "str" } },
            { sig: "NAM5", v: { t: "raw" } },
          ],
        },
        sorted: true,
      },
    ],
    ADDN: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "OBND",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
          ],
        },
      },
      {
        g: [
          { sig: "MODL", v: { t: "str" } },
          { sig: "MODT", v: { t: "raw" } },
          {
            sig: "MODS",
            v: {
              t: "array",
              e: { t: "struct", m: [{ t: "bytes", n: 0 }, { t: "fid" }, { t: "int", n: 4 }] },
              c: -1,
              sorted: true,
            },
          },
        ],
      },
      { sig: "DATA", v: { t: "int", n: 4 } },
      { sig: "SNAM", v: { t: "fid" } },
      {
        sig: "DNAM",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2 },
            { t: "int", n: 2 },
          ],
        },
      },
    ],
    AVIF: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      { sig: "FULL", v: { t: "lstr" } },
      { sig: "DESC", v: { t: "lstr" } },
      { sig: "ANAM", v: { t: "str" } },
      { sig: "CNAM", v: { t: "bytes", n: 0 } },
      {
        sig: "AVSK",
        v: {
          t: "struct",
          m: [
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
          ],
        },
      },
      {
        r: {
          g: [
            { sig: "PNAM", v: { t: "fid" } },
            { sig: "FNAM", v: { t: "bytes", n: 0 } },
            { sig: "XNAM", v: { t: "int", n: 4 } },
            { sig: "YNAM", v: { t: "int", n: 4 } },
            { sig: "HNAM", v: { t: "float", d: 6, scale: 1 } },
            { sig: "VNAM", v: { t: "float", d: 6, scale: 1 } },
            { sig: "SNAM", v: { t: "fid" } },
            { r: { sig: "CNAM", v: { t: "int", n: 4 } } },
            { sig: "INAM", v: { t: "int", n: 4 } },
          ],
        },
      },
    ],
    CAMS: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        g: [
          { sig: "MODL", v: { t: "str" } },
          { sig: "MODT", v: { t: "raw" } },
          {
            sig: "MODS",
            v: {
              t: "array",
              e: { t: "struct", m: [{ t: "bytes", n: 0 }, { t: "fid" }, { t: "int", n: 4 }] },
              c: -1,
              sorted: true,
            },
          },
        ],
      },
      {
        sig: "DATA",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            {
              t: "struct",
              m: [
                { t: "float", d: 6, scale: 1 },
                { t: "float", d: 6, scale: 1 },
                { t: "float", d: 6, scale: 1 },
              ],
            },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
          ],
        },
      },
      { sig: "MNAM", v: { t: "fid" } },
    ],
    CPTH: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        r: {
          g: [
            {
              sig: "CTDA",
              v: {
                t: "struct",
                m: [
                  { t: "int", n: 1 },
                  { t: "bytes", n: 3, p: "ignore" },
                  { t: "raw" },
                  { t: "int", n: 2 },
                  { t: "bytes", n: 2, p: "ignore" },
                  { t: "raw" },
                  { t: "raw" },
                  { t: "int", n: 4 },
                  { t: "raw" },
                  { t: "int", n: 4 },
                ],
              },
            },
            { sig: "CIS1", v: { t: "str" } },
            { sig: "CIS2", v: { t: "str" } },
          ],
        },
      },
      { sig: "ANAM", v: { t: "array", e: { t: "fid" }, c: 2, sorted: false } },
      { sig: "DATA", v: { t: "int", n: 1 } },
      { r: { sig: "SNAM", v: { t: "fid" } } },
    ],
    VTYP: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      { sig: "DNAM", v: { t: "int", n: 1 } },
    ],
    MATT: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      { sig: "PNAM", v: { t: "fid" } },
      { sig: "MNAM", v: { t: "str" } },
      {
        sig: "CNAM",
        v: {
          t: "struct",
          m: [
            { t: "float", d: 0, scale: 255 },
            { t: "float", d: 0, scale: 255 },
            { t: "float", d: 0, scale: 255 },
          ],
        },
      },
      { sig: "BNAM", v: { t: "float", d: 6, scale: 1 } },
      { sig: "FNAM", v: { t: "int", n: 4 } },
      { sig: "HNAM", v: { t: "fid" } },
    ],
    IPCT: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        g: [
          { sig: "MODL", v: { t: "str" } },
          { sig: "MODT", v: { t: "raw" } },
          {
            sig: "MODS",
            v: {
              t: "array",
              e: { t: "struct", m: [{ t: "bytes", n: 0 }, { t: "fid" }, { t: "int", n: 4 }] },
              c: -1,
              sorted: true,
            },
          },
        ],
      },
      {
        sig: "DATA",
        v: {
          t: "struct",
          m: [
            { t: "float", d: 6, scale: 1 },
            { t: "int", n: 4 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "int", n: 4 },
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "bytes", n: 2 },
          ],
        },
      },
      {
        sig: "DODT",
        v: {
          t: "struct",
          m: [
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            {
              t: "struct",
              m: [
                { t: "float", d: 6, scale: 1 },
                { t: "int", n: 1 },
              ],
            },
            { t: "int", n: 1 },
            { t: "bytes", n: 2 },
            {
              t: "struct",
              m: [
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "bytes", n: 1 },
              ],
            },
          ],
        },
      },
      { sig: "DNAM", v: { t: "fid" } },
      { sig: "ENAM", v: { t: "fid" } },
      { sig: "SNAM", v: { t: "fid" } },
      { sig: "NAM1", v: { t: "fid" } },
      { sig: "NAM2", v: { t: "fid" } },
    ],
    IPDS: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      { r: { sig: "PNAM", v: { t: "struct", m: [{ t: "fid" }, { t: "fid" }] } }, sorted: true },
    ],
    ECZN: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      { sig: "DATA", v: { t: "raw" } },
    ],
    LCTN: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "ACPR",
        v: {
          t: "array",
          e: {
            t: "struct",
            m: [
              { t: "fid", p: "benign" },
              { t: "fid", p: "benign" },
              { t: "int", n: 2, p: "benign" },
              { t: "int", n: 2, p: "benign" },
            ],
            p: "benign",
          },
          c: 0,
          sorted: true,
          p: "benign",
        },
        p: "benign",
      },
      {
        sig: "LCPR",
        v: {
          t: "array",
          e: {
            t: "struct",
            m: [
              { t: "fid", p: "benign" },
              { t: "fid", p: "benign" },
              { t: "int", n: 2, p: "benign" },
              { t: "int", n: 2, p: "benign" },
            ],
            p: "benign",
          },
          c: 0,
          sorted: true,
          p: "benign",
        },
        p: "benign",
      },
      {
        sig: "RCPR",
        v: { t: "array", e: { t: "fid", p: "benign" }, c: 0, sorted: true, p: "benign" },
        p: "benign",
      },
      {
        sig: "ACUN",
        v: {
          t: "array",
          e: {
            t: "struct",
            m: [
              { t: "fid", p: "benign" },
              { t: "fid", p: "benign" },
              { t: "fid", p: "benign" },
            ],
            p: "benign",
          },
          c: 0,
          sorted: true,
          p: "benign",
        },
        p: "benign",
      },
      {
        sig: "LCUN",
        v: {
          t: "array",
          e: {
            t: "struct",
            m: [
              { t: "fid", p: "benign" },
              { t: "fid", p: "benign" },
              { t: "fid", p: "benign" },
            ],
            p: "benign",
          },
          c: 0,
          sorted: true,
          p: "benign",
        },
        p: "benign",
      },
      {
        sig: "RCUN",
        v: { t: "array", e: { t: "fid", p: "benign" }, c: 0, sorted: true, p: "benign" },
        p: "benign",
      },
      {
        sig: "ACSR",
        v: {
          t: "array",
          e: {
            t: "struct",
            m: [
              { t: "fid", p: "benign" },
              { t: "fid", p: "benign" },
              { t: "fid", p: "benign" },
              { t: "int", n: 2, p: "benign" },
              { t: "int", n: 2, p: "benign" },
            ],
            p: "benign",
          },
          c: 0,
          sorted: true,
          p: "benign",
        },
        p: "benign",
      },
      {
        sig: "LCSR",
        v: {
          t: "array",
          e: {
            t: "struct",
            m: [
              { t: "fid", p: "benign" },
              { t: "fid", p: "benign" },
              { t: "fid", p: "benign" },
              { t: "int", n: 2, p: "benign" },
              { t: "int", n: 2, p: "benign" },
            ],
            p: "benign",
          },
          c: 0,
          sorted: true,
          p: "benign",
        },
        p: "benign",
      },
      {
        sig: "RCSR",
        v: { t: "array", e: { t: "fid", p: "benign" }, c: 0, sorted: true, p: "benign" },
        p: "benign",
      },
      {
        r: {
          sig: "ACEC",
          v: {
            t: "struct",
            m: [
              { t: "fid", p: "benign" },
              {
                t: "array",
                e: {
                  t: "struct",
                  m: [
                    { t: "int", n: 2, p: "benign" },
                    { t: "int", n: 2, p: "benign" },
                  ],
                },
                c: 0,
                sorted: true,
                p: "benign",
              },
            ],
            p: "benign",
          },
          p: "benign",
        },
        sorted: true,
      },
      {
        r: {
          sig: "LCEC",
          v: {
            t: "struct",
            m: [
              { t: "fid", p: "benign" },
              {
                t: "array",
                e: {
                  t: "struct",
                  m: [
                    { t: "int", n: 2, p: "benign" },
                    { t: "int", n: 2, p: "benign" },
                  ],
                },
                c: 0,
                sorted: true,
                p: "benign",
              },
            ],
            p: "benign",
          },
          p: "benign",
        },
        sorted: true,
      },
      {
        r: {
          sig: "RCEC",
          v: {
            t: "struct",
            m: [
              { t: "fid", p: "benign" },
              {
                t: "array",
                e: {
                  t: "struct",
                  m: [
                    { t: "int", n: 2, p: "benign" },
                    { t: "int", n: 2, p: "benign" },
                  ],
                },
                c: 0,
                sorted: true,
                p: "benign",
              },
            ],
            p: "benign",
          },
          p: "benign",
        },
        sorted: true,
      },
      {
        sig: "ACID",
        v: { t: "array", e: { t: "fid", p: "benign" }, c: 0, sorted: true, p: "benign" },
        p: "benign",
      },
      {
        sig: "LCID",
        v: { t: "array", e: { t: "fid", p: "benign" }, c: 0, sorted: true, p: "benign" },
        p: "benign",
      },
      {
        sig: "ACEP",
        v: {
          t: "array",
          e: {
            t: "struct",
            m: [
              { t: "fid", p: "benign" },
              { t: "fid", p: "benign" },
              { t: "int", n: 1, p: "benign" },
              { t: "bytes", n: 3, p: "ignore" },
            ],
          },
          c: 0,
          sorted: true,
          p: "benign",
        },
        p: "benign",
      },
      {
        sig: "LCEP",
        v: {
          t: "array",
          e: {
            t: "struct",
            m: [
              { t: "fid", p: "benign" },
              { t: "fid", p: "benign" },
              { t: "int", n: 1, p: "benign" },
              { t: "bytes", n: 3, p: "ignore" },
            ],
          },
          c: 0,
          sorted: true,
          p: "benign",
        },
        p: "benign",
      },
      { sig: "FULL", v: { t: "lstr" } },
      { sig: "KSIZ", v: { t: "int", n: 4, p: "benign" }, p: "benign" },
      { sig: "KWDA", v: { t: "array", e: { t: "fid" }, c: 0, sorted: true } },
      { sig: "PNAM", v: { t: "fid" } },
      { sig: "NAM1", v: { t: "fid" } },
      { sig: "FNAM", v: { t: "fid" } },
      { sig: "MNAM", v: { t: "fid" } },
      { sig: "RNAM", v: { t: "float", d: 6, scale: 1 } },
      { sig: "NAM0", v: { t: "fid" } },
      {
        sig: "CNAM",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "int", n: 1 },
          ],
        },
      },
    ],
    MESG: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      { sig: "DESC", v: { t: "lstr" } },
      { sig: "FULL", v: { t: "lstr" } },
      { sig: "INAM", v: { t: "fid", p: "ignore" }, p: "ignore" },
      { sig: "QNAM", v: { t: "fid" } },
      { sig: "DNAM", v: { t: "int", n: 4 } },
      { sig: "TNAM", v: { t: "int", n: 4 } },
      {
        r: {
          g: [
            { sig: "ITXT", v: { t: "lstr" } },
            {
              r: {
                g: [
                  {
                    sig: "CTDA",
                    v: {
                      t: "struct",
                      m: [
                        { t: "int", n: 1 },
                        { t: "bytes", n: 3, p: "ignore" },
                        { t: "raw" },
                        { t: "int", n: 2 },
                        { t: "bytes", n: 2, p: "ignore" },
                        { t: "raw" },
                        { t: "raw" },
                        { t: "int", n: 4 },
                        { t: "raw" },
                        { t: "int", n: 4 },
                      ],
                    },
                  },
                  { sig: "CIS1", v: { t: "str" } },
                  { sig: "CIS2", v: { t: "str" } },
                ],
              },
            },
          ],
        },
      },
    ],
    DOBJ: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "DNAM",
        v: {
          t: "array",
          e: {
            t: "struct",
            m: [
              { t: "int", n: 4, p: "ignoreEmpty" },
              { t: "fid", p: "ignoreEmpty" },
            ],
          },
          c: 0,
          sorted: true,
          p: "ignoreEmpty",
        },
        p: "ignoreEmpty",
      },
    ],
    LGTM: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "DATA",
        v: {
          t: "struct",
          m: [
            {
              t: "struct",
              m: [
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "bytes", n: 1 },
              ],
            },
            {
              t: "struct",
              m: [
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "bytes", n: 1 },
              ],
            },
            {
              t: "struct",
              m: [
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "bytes", n: 1 },
              ],
            },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            {
              t: "struct",
              m: [
                {
                  t: "struct",
                  m: [
                    {
                      t: "struct",
                      m: [
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "bytes", n: 1 },
                      ],
                    },
                    {
                      t: "struct",
                      m: [
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "bytes", n: 1 },
                      ],
                    },
                    {
                      t: "struct",
                      m: [
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "bytes", n: 1 },
                      ],
                    },
                    {
                      t: "struct",
                      m: [
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "bytes", n: 1 },
                      ],
                    },
                    {
                      t: "struct",
                      m: [
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "bytes", n: 1 },
                      ],
                    },
                    {
                      t: "struct",
                      m: [
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "bytes", n: 1 },
                      ],
                    },
                  ],
                },
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
                { t: "float", d: 6, scale: 1, p: "ignore" },
              ],
            },
            {
              t: "struct",
              m: [
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "bytes", n: 1 },
              ],
            },
            { t: "float", d: 6, scale: 1 },
            {
              t: "struct",
              m: [
                { t: "float", d: 6, scale: 1 },
                { t: "float", d: 6, scale: 1 },
              ],
            },
            { t: "bytes", n: 4 },
          ],
        },
      },
      {
        sig: "DALC",
        v: {
          t: "struct",
          m: [
            {
              t: "struct",
              m: [
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
              ],
            },
            {
              t: "struct",
              m: [
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "bytes", n: 1 },
              ],
            },
            { t: "float", d: 6, scale: 1 },
          ],
        },
      },
    ],
    MUSC: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      { sig: "FNAM", v: { t: "int", n: 4 } },
      {
        sig: "PNAM",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2 },
            { t: "int", n: 2 },
          ],
        },
      },
      { sig: "WNAM", v: { t: "float", d: 6, scale: 1 } },
      { sig: "TNAM", v: { t: "array", e: { t: "fid" }, c: 0, sorted: false } },
    ],
    FSTP: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      { sig: "DATA", v: { t: "fid" } },
      { sig: "ANAM", v: { t: "str" } },
    ],
    FSTS: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "XCNT",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            { t: "int", n: 4 },
          ],
        },
      },
      { sig: "DATA", v: { t: "array", e: { t: "fid" }, c: 0, sorted: false } },
    ],
    SMBN: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      { sig: "PNAM", v: { t: "fid" } },
      { sig: "SNAM", v: { t: "fid", p: "benign" }, p: "benign" },
      { sig: "CITC", v: { t: "int", n: 4, p: "benign" }, p: "benign" },
      {
        r: {
          g: [
            {
              sig: "CTDA",
              v: {
                t: "struct",
                m: [
                  { t: "int", n: 1 },
                  { t: "bytes", n: 3, p: "ignore" },
                  { t: "raw" },
                  { t: "int", n: 2 },
                  { t: "bytes", n: 2, p: "ignore" },
                  { t: "raw" },
                  { t: "raw" },
                  { t: "int", n: 4 },
                  { t: "raw" },
                  { t: "int", n: 4 },
                ],
              },
            },
            { sig: "CIS1", v: { t: "str" } },
            { sig: "CIS2", v: { t: "str" } },
          ],
        },
      },
      { sig: "DNAM", v: { t: "int", n: 4 } },
      { sig: "XNAM", v: { t: "int", n: 4 } },
    ],
    SMQN: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      { sig: "PNAM", v: { t: "fid" } },
      { sig: "SNAM", v: { t: "fid", p: "benign" }, p: "benign" },
      { sig: "CITC", v: { t: "int", n: 4, p: "benign" }, p: "benign" },
      {
        r: {
          g: [
            {
              sig: "CTDA",
              v: {
                t: "struct",
                m: [
                  { t: "int", n: 1 },
                  { t: "bytes", n: 3, p: "ignore" },
                  { t: "raw" },
                  { t: "int", n: 2 },
                  { t: "bytes", n: 2, p: "ignore" },
                  { t: "raw" },
                  { t: "raw" },
                  { t: "int", n: 4 },
                  { t: "raw" },
                  { t: "int", n: 4 },
                ],
              },
            },
            { sig: "CIS1", v: { t: "str" } },
            { sig: "CIS2", v: { t: "str" } },
          ],
        },
      },
      {
        sig: "DNAM",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2 },
            { t: "int", n: 2 },
          ],
        },
      },
      { sig: "XNAM", v: { t: "int", n: 4 } },
      { sig: "MNAM", v: { t: "int", n: 4 } },
      { sig: "QNAM", v: { t: "int", n: 4, p: "benign" }, p: "benign" },
      {
        r: {
          g: [
            { sig: "NNAM", v: { t: "fid" } },
            { sig: "FNAM", v: { t: "int", n: 4 } },
            { sig: "RNAM", v: { t: "float", d: 6, scale: 0.041666666666666664 } },
          ],
        },
      },
    ],
    SMEN: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      { sig: "PNAM", v: { t: "fid" } },
      { sig: "SNAM", v: { t: "fid", p: "benign" }, p: "benign" },
      { sig: "CITC", v: { t: "int", n: 4, p: "benign" }, p: "benign" },
      {
        r: {
          g: [
            {
              sig: "CTDA",
              v: {
                t: "struct",
                m: [
                  { t: "int", n: 1 },
                  { t: "bytes", n: 3, p: "ignore" },
                  { t: "raw" },
                  { t: "int", n: 2 },
                  { t: "bytes", n: 2, p: "ignore" },
                  { t: "raw" },
                  { t: "raw" },
                  { t: "int", n: 4 },
                  { t: "raw" },
                  { t: "int", n: 4 },
                ],
              },
            },
            { sig: "CIS1", v: { t: "str" } },
            { sig: "CIS2", v: { t: "str" } },
          ],
        },
      },
      { sig: "DNAM", v: { t: "int", n: 4 } },
      { sig: "XNAM", v: { t: "int", n: 4 } },
      { sig: "ENAM", v: { t: "int", n: 4 } },
    ],
    DLBR: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      { sig: "QNAM", v: { t: "fid" } },
      { sig: "TNAM", v: { t: "int", n: 4 } },
      { sig: "DNAM", v: { t: "int", n: 4 } },
      { sig: "SNAM", v: { t: "fid" } },
    ],
    MUST: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      { sig: "CNAM", v: { t: "int", n: 4 } },
      { sig: "FLTV", v: { t: "float", d: 6, scale: 1 } },
      { sig: "DNAM", v: { t: "float", d: 6, scale: 1 } },
      { sig: "ANAM", v: { t: "str" } },
      { sig: "BNAM", v: { t: "str" } },
      {
        sig: "LNAM",
        v: {
          t: "struct",
          m: [
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "int", n: 4 },
          ],
        },
      },
      { sig: "FNAM", v: { t: "array", e: { t: "float", d: 6, scale: 1 }, c: 0, sorted: false } },
      { sig: "CITC", v: { t: "int", n: 4, p: "benign" }, p: "benign" },
      {
        r: {
          g: [
            {
              sig: "CTDA",
              v: {
                t: "struct",
                m: [
                  { t: "int", n: 1 },
                  { t: "bytes", n: 3, p: "ignore" },
                  { t: "raw" },
                  { t: "int", n: 2 },
                  { t: "bytes", n: 2, p: "ignore" },
                  { t: "raw" },
                  { t: "raw" },
                  { t: "int", n: 4 },
                  { t: "raw" },
                  { t: "int", n: 4 },
                ],
              },
            },
            { sig: "CIS1", v: { t: "str" } },
            { sig: "CIS2", v: { t: "str" } },
          ],
        },
      },
      { sig: "SNAM", v: { t: "array", e: { t: "fid" }, c: 0, sorted: false } },
    ],
    DLVW: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      { sig: "QNAM", v: { t: "fid" } },
      { r: { sig: "BNAM", v: { t: "fid" } } },
      { r: { sig: "TNAM", v: { t: "fid" } } },
      { sig: "ENAM", v: { t: "raw" } },
      { sig: "DNAM", v: { t: "int", n: 1 } },
    ],
    WOOP: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      { sig: "FULL", v: { t: "lstr" } },
      { sig: "TNAM", v: { t: "lstr" } },
    ],
    SHOU: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      { sig: "FULL", v: { t: "lstr" } },
      { sig: "MDOB", v: { t: "fid" } },
      { sig: "DESC", v: { t: "lstr" } },
      {
        r: {
          sig: "SNAM",
          v: { t: "struct", m: [{ t: "fid" }, { t: "fid" }, { t: "float", d: 6, scale: 1 }] },
        },
      },
    ],
    EQUP: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      { sig: "PNAM", v: { t: "array", e: { t: "fid" }, c: 0, sorted: false } },
      { sig: "DATA", v: { t: "int", n: 4 } },
    ],
    RELA: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "DATA",
        v: {
          t: "struct",
          m: [
            { t: "fid" },
            { t: "fid" },
            { t: "int", n: 2 },
            { t: "bytes", n: 1 },
            { t: "int", n: 1 },
            { t: "fid" },
          ],
        },
      },
    ],
    SCEN: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "VMAD",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2, p: "ignore" },
            { t: "int", n: 2, p: "ignore" },
            {
              t: "array",
              e: {
                t: "struct",
                m: [
                  { t: "bytes", n: 0 },
                  { t: "int", n: 1 },
                  {
                    t: "array",
                    e: {
                      t: "struct",
                      m: [
                        { t: "bytes", n: 0 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "raw" },
                      ],
                    },
                    c: -2,
                    sorted: true,
                  },
                ],
              },
              c: -2,
              sorted: true,
            },
            {
              t: "struct",
              m: [
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "bytes", n: 0 },
                {
                  t: "array",
                  e: {
                    t: "struct",
                    m: [
                      { t: "int", n: 1 },
                      { t: "bytes", n: 0 },
                      { t: "bytes", n: 0 },
                    ],
                  },
                  c: 0,
                  sorted: false,
                },
                {
                  t: "array",
                  e: {
                    t: "struct",
                    m: [
                      { t: "int", n: 1 },
                      { t: "int", n: 1 },
                      { t: "int", n: 2 },
                      { t: "int", n: 1 },
                      { t: "int", n: 1 },
                      { t: "bytes", n: 0 },
                      { t: "bytes", n: 0 },
                    ],
                  },
                  c: -2,
                  sorted: false,
                },
              ],
            },
          ],
        },
      },
      { sig: "FNAM", v: { t: "int", n: 4 } },
      {
        r: {
          g: [
            { sig: "HNAM", v: { t: "empty" } },
            { sig: "NAM0", v: { t: "str" } },
            {
              g: [
                {
                  r: {
                    g: [
                      {
                        sig: "CTDA",
                        v: {
                          t: "struct",
                          m: [
                            { t: "int", n: 1 },
                            { t: "bytes", n: 3, p: "ignore" },
                            { t: "raw" },
                            { t: "int", n: 2 },
                            { t: "bytes", n: 2, p: "ignore" },
                            { t: "raw" },
                            { t: "raw" },
                            { t: "int", n: 4 },
                            { t: "raw" },
                            { t: "int", n: 4 },
                          ],
                        },
                      },
                      { sig: "CIS1", v: { t: "str" } },
                      { sig: "CIS2", v: { t: "str" } },
                    ],
                  },
                },
              ],
            },
            { sig: "NEXT", v: { t: "empty" } },
            {
              g: [
                {
                  r: {
                    g: [
                      {
                        sig: "CTDA",
                        v: {
                          t: "struct",
                          m: [
                            { t: "int", n: 1 },
                            { t: "bytes", n: 3, p: "ignore" },
                            { t: "raw" },
                            { t: "int", n: 2 },
                            { t: "bytes", n: 2, p: "ignore" },
                            { t: "raw" },
                            { t: "raw" },
                            { t: "int", n: 4 },
                            { t: "raw" },
                            { t: "int", n: 4 },
                          ],
                        },
                      },
                      { sig: "CIS1", v: { t: "str" } },
                      { sig: "CIS2", v: { t: "str" } },
                    ],
                  },
                },
              ],
            },
            {
              g: [
                { sig: "SCHR", v: { t: "bytes", n: 0 } },
                { sig: "SCDA", v: { t: "bytes", n: 0 } },
                { sig: "SCTX", v: { t: "bytes", n: 0 } },
                { sig: "QNAM", v: { t: "bytes", n: 0 } },
                { sig: "SCRO", v: { t: "bytes", n: 0 } },
              ],
            },
            { sig: "NEXT", v: { t: "empty" } },
            {
              g: [
                { sig: "SCHR", v: { t: "bytes", n: 0 } },
                { sig: "SCDA", v: { t: "bytes", n: 0 } },
                { sig: "SCTX", v: { t: "bytes", n: 0 } },
                { sig: "QNAM", v: { t: "bytes", n: 0 } },
                { sig: "SCRO", v: { t: "bytes", n: 0 } },
              ],
            },
            { sig: "WNAM", v: { t: "int", n: 4 } },
            { sig: "HNAM", v: { t: "empty" } },
          ],
        },
      },
      {
        r: {
          g: [
            { sig: "ALID", v: { t: "int", n: 4 } },
            { sig: "LNAM", v: { t: "int", n: 4 } },
            { sig: "DNAM", v: { t: "int", n: 4 } },
          ],
        },
      },
      {
        r: {
          g: [
            { sig: "ANAM", v: { t: "int", n: 2 } },
            { sig: "NAM0", v: { t: "str" } },
            { sig: "ALID", v: { t: "int", n: 4 } },
            { sig: "LNAM", v: { t: "bytes", n: 0 } },
            { sig: "INAM", v: { t: "int", n: 4 } },
            { sig: "FNAM", v: { t: "int", n: 4 } },
            { sig: "SNAM", v: { t: "int", n: 4 } },
            { sig: "ENAM", v: { t: "int", n: 4 } },
            {
              g: [
                {
                  g: [
                    { sig: "DATA", v: { t: "fid" } },
                    { sig: "HTID", v: { t: "int", n: 4 } },
                    { sig: "DMAX", v: { t: "float", d: 6, scale: 1 } },
                    { sig: "DMIN", v: { t: "float", d: 6, scale: 1 } },
                    { sig: "DEMO", v: { t: "int", n: 4 } },
                    { sig: "DEVA", v: { t: "int", n: 4 } },
                  ],
                },
                { g: [{ r: { sig: "PNAM", v: { t: "fid" } } }] },
                { g: [{ sig: "SNAM", v: { t: "float", d: 6, scale: 1 } }] },
              ],
              union: true,
            },
            {
              g: [
                { sig: "SCHR", v: { t: "bytes", n: 0 } },
                { sig: "SCDA", v: { t: "bytes", n: 0 } },
                { sig: "SCTX", v: { t: "bytes", n: 0 } },
                { sig: "QNAM", v: { t: "bytes", n: 0 } },
                { sig: "SCRO", v: { t: "bytes", n: 0 } },
              ],
            },
            { sig: "ANAM", v: { t: "raw" } },
          ],
        },
      },
      {
        g: [
          { sig: "SCHR", v: { t: "bytes", n: 0 } },
          { sig: "SCDA", v: { t: "bytes", n: 0 } },
          { sig: "SCTX", v: { t: "bytes", n: 0 } },
          { sig: "QNAM", v: { t: "bytes", n: 0 } },
          { sig: "SCRO", v: { t: "bytes", n: 0 } },
        ],
      },
      { sig: "NEXT", v: { t: "empty" } },
      {
        g: [
          { sig: "SCHR", v: { t: "bytes", n: 0 } },
          { sig: "SCDA", v: { t: "bytes", n: 0 } },
          { sig: "SCTX", v: { t: "bytes", n: 0 } },
          { sig: "QNAM", v: { t: "bytes", n: 0 } },
          { sig: "SCRO", v: { t: "bytes", n: 0 } },
        ],
      },
      { sig: "PNAM", v: { t: "fid" } },
      { sig: "INAM", v: { t: "int", n: 4 } },
      {
        sig: "VNAM",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            { t: "int", n: 4 },
          ],
        },
      },
      {
        r: {
          g: [
            {
              sig: "CTDA",
              v: {
                t: "struct",
                m: [
                  { t: "int", n: 1 },
                  { t: "bytes", n: 3, p: "ignore" },
                  { t: "raw" },
                  { t: "int", n: 2 },
                  { t: "bytes", n: 2, p: "ignore" },
                  { t: "raw" },
                  { t: "raw" },
                  { t: "int", n: 4 },
                  { t: "raw" },
                  { t: "int", n: 4 },
                ],
              },
            },
            { sig: "CIS1", v: { t: "str" } },
            { sig: "CIS2", v: { t: "str" } },
          ],
        },
      },
    ],
    ASTP: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      { sig: "MPRT", v: { t: "str" } },
      { sig: "FPRT", v: { t: "str" } },
      { sig: "MCHT", v: { t: "str" } },
      { sig: "FCHT", v: { t: "str" } },
      { sig: "DATA", v: { t: "int", n: 4 } },
    ],
    OTFT: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      { sig: "INAM", v: { t: "array", e: { t: "fid" }, c: 0, sorted: true } },
    ],
    ARTO: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "OBND",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
          ],
        },
      },
      {
        g: [
          { sig: "MODL", v: { t: "str" } },
          { sig: "MODT", v: { t: "raw" } },
          {
            sig: "MODS",
            v: {
              t: "array",
              e: { t: "struct", m: [{ t: "bytes", n: 0 }, { t: "fid" }, { t: "int", n: 4 }] },
              c: -1,
              sorted: true,
            },
          },
        ],
      },
      { sig: "DNAM", v: { t: "int", n: 4 } },
    ],
    MATO: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        g: [
          { sig: "MODL", v: { t: "str" } },
          { sig: "MODT", v: { t: "raw" } },
          {
            sig: "MODS",
            v: {
              t: "array",
              e: { t: "struct", m: [{ t: "bytes", n: 0 }, { t: "fid" }, { t: "int", n: 4 }] },
              c: -1,
              sorted: true,
            },
          },
        ],
      },
      { r: { sig: "DNAM", v: { t: "bytes", n: 0, p: "ignore" }, p: "ignore" } },
      {
        sig: "DATA",
        v: {
          t: "struct",
          m: [
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            {
              t: "struct",
              m: [
                { t: "float", d: 6, scale: 1 },
                { t: "float", d: 6, scale: 1 },
                { t: "float", d: 6, scale: 1 },
              ],
            },
            { t: "float", d: 6, scale: 1 },
            {
              t: "struct",
              m: [
                { t: "float", d: 0, scale: 255 },
                { t: "float", d: 0, scale: 255 },
                { t: "float", d: 0, scale: 255 },
              ],
            },
            { t: "int", n: 4 },
            { t: "int", n: 1 },
            { t: "bytes", n: 3, p: "ignore" },
          ],
        },
      },
    ],
    MOVT: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      { sig: "MNAM", v: { t: "str" } },
      {
        sig: "SPED",
        v: {
          t: "struct",
          m: [
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 4, scale: 57.29577951308232, angle: true },
            { t: "float", d: 4, scale: 57.29577951308232, angle: true },
            { t: "float", d: 4, scale: 57.29577951308232, angle: true },
          ],
        },
      },
      {
        sig: "INAM",
        v: {
          t: "struct",
          m: [
            { t: "float", d: 6, scale: 57.29577951308232 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 57.29577951308232 },
          ],
        },
      },
    ],
    SNDR: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      { sig: "CNAM", v: { t: "int", n: 4 } },
      { sig: "GNAM", v: { t: "fid" } },
      { sig: "SNAM", v: { t: "fid" } },
      { r: { g: [{ sig: "ANAM", v: { t: "str" } }] } },
      { sig: "ONAM", v: { t: "fid" } },
      { sig: "FNAM", v: { t: "lstr", p: "ignore" }, p: "ignore" },
      {
        r: {
          g: [
            {
              sig: "CTDA",
              v: {
                t: "struct",
                m: [
                  { t: "int", n: 1 },
                  { t: "bytes", n: 3, p: "ignore" },
                  { t: "raw" },
                  { t: "int", n: 2 },
                  { t: "bytes", n: 2, p: "ignore" },
                  { t: "raw" },
                  { t: "raw" },
                  { t: "int", n: 4 },
                  { t: "raw" },
                  { t: "int", n: 4 },
                ],
              },
            },
            { sig: "CIS1", v: { t: "str" } },
            { sig: "CIS2", v: { t: "str" } },
          ],
        },
      },
      {
        sig: "LNAM",
        v: {
          t: "struct",
          m: [
            { t: "bytes", n: 1 },
            { t: "int", n: 1 },
            { t: "bytes", n: 1 },
            { t: "int", n: 1 },
          ],
        },
      },
      {
        sig: "BNAM",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "int", n: 2 },
          ],
        },
      },
    ],
    DUAL: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "OBND",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
          ],
        },
      },
      {
        sig: "DATA",
        v: {
          t: "struct",
          m: [
            { t: "fid" },
            { t: "fid" },
            { t: "fid" },
            { t: "fid" },
            { t: "fid" },
            { t: "int", n: 4 },
          ],
        },
      },
    ],
    SNCT: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      { sig: "FULL", v: { t: "lstr" } },
      { sig: "FNAM", v: { t: "int", n: 4 } },
      { sig: "PNAM", v: { t: "fid" } },
      { sig: "VNAM", v: { t: "int", n: 2 } },
      { sig: "UNAM", v: { t: "int", n: 2 } },
    ],
    SOPM: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "NAM1",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 1 },
            { t: "bytes", n: 2 },
            { t: "int", n: 1 },
          ],
        },
      },
      { sig: "FNAM", v: { t: "bytes", n: 0 } },
      { sig: "MNAM", v: { t: "int", n: 4 } },
      { sig: "CNAM", v: { t: "bytes", n: 0 } },
      { sig: "SNAM", v: { t: "bytes", n: 0 } },
      {
        sig: "ONAM",
        v: {
          t: "struct",
          m: [
            {
              t: "array",
              e: {
                t: "struct",
                m: [
                  { t: "int", n: 1 },
                  { t: "int", n: 1 },
                  { t: "int", n: 1 },
                  { t: "int", n: 1 },
                  { t: "int", n: 1 },
                  { t: "int", n: 1 },
                  { t: "int", n: 1 },
                  { t: "int", n: 1 },
                ],
              },
              c: 3,
              sorted: false,
            },
          ],
        },
      },
      {
        sig: "ANAM",
        v: {
          t: "struct",
          m: [
            { t: "bytes", n: 4 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "array", e: { t: "int", n: 1 }, c: 5, sorted: false },
            { t: "bytes", n: 3 },
          ],
        },
      },
    ],
    COLL: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      { sig: "DESC", v: { t: "lstr" } },
      { sig: "BNAM", v: { t: "int", n: 4 } },
      {
        sig: "FNAM",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "int", n: 1 },
          ],
        },
      },
      { sig: "GNAM", v: { t: "int", n: 4 } },
      { sig: "MNAM", v: { t: "str" } },
      { sig: "INTV", v: { t: "int", n: 4 } },
      { sig: "CNAM", v: { t: "array", e: { t: "fid" }, c: 0, sorted: true } },
    ],
    CLFM: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      { sig: "FULL", v: { t: "lstr" } },
      {
        sig: "CNAM",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "int", n: 1 },
          ],
        },
      },
      { sig: "FNAM", v: { t: "int", n: 4 } },
    ],
    REVB: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "DATA",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "int", n: 1 },
          ],
        },
      },
    ],
    GRAS: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "OBND",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
          ],
        },
      },
      {
        g: [
          { sig: "MODL", v: { t: "str" } },
          { sig: "MODT", v: { t: "raw" } },
          {
            sig: "MODS",
            v: {
              t: "array",
              e: { t: "struct", m: [{ t: "bytes", n: 0 }, { t: "fid" }, { t: "int", n: 4 }] },
              c: -1,
              sorted: true,
            },
          },
        ],
      },
      {
        sig: "DATA",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "bytes", n: 1 },
            { t: "int", n: 2 },
            { t: "bytes", n: 2 },
            { t: "int", n: 4 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "int", n: 1 },
            { t: "bytes", n: 3 },
          ],
        },
      },
    ],
    IDLE: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        r: {
          g: [
            {
              sig: "CTDA",
              v: {
                t: "struct",
                m: [
                  { t: "int", n: 1 },
                  { t: "bytes", n: 3, p: "ignore" },
                  { t: "raw" },
                  { t: "int", n: 2 },
                  { t: "bytes", n: 2, p: "ignore" },
                  { t: "raw" },
                  { t: "raw" },
                  { t: "int", n: 4 },
                  { t: "raw" },
                  { t: "int", n: 4 },
                ],
              },
            },
            { sig: "CIS1", v: { t: "str" } },
            { sig: "CIS2", v: { t: "str" } },
          ],
        },
      },
      { sig: "DNAM", v: { t: "str" } },
      { sig: "ENAM", v: { t: "str" } },
      { sig: "ANAM", v: { t: "array", e: { t: "fid" }, c: 2, sorted: false } },
      {
        sig: "DATA",
        v: {
          t: "struct",
          m: [
            {
              t: "struct",
              m: [
                { t: "int", n: 1 },
                { t: "int", n: 1 },
              ],
            },
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "int", n: 2 },
          ],
          p: "ignore",
        },
        p: "ignore",
      },
    ],
    INFO: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "VMAD",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2, p: "ignore" },
            { t: "int", n: 2, p: "ignore" },
            {
              t: "array",
              e: {
                t: "struct",
                m: [
                  { t: "bytes", n: 0 },
                  { t: "int", n: 1 },
                  {
                    t: "array",
                    e: {
                      t: "struct",
                      m: [
                        { t: "bytes", n: 0 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "raw" },
                      ],
                    },
                    c: -2,
                    sorted: true,
                  },
                ],
              },
              c: -2,
              sorted: true,
            },
            {
              t: "struct",
              m: [
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "bytes", n: 0 },
                {
                  t: "array",
                  e: {
                    t: "struct",
                    m: [
                      { t: "int", n: 1 },
                      { t: "bytes", n: 0 },
                      { t: "bytes", n: 0 },
                    ],
                  },
                  c: 0,
                  sorted: false,
                },
              ],
            },
          ],
        },
      },
      { sig: "DATA", v: { t: "bytes", n: 0 } },
      {
        sig: "ENAM",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2 },
            { t: "int", n: 2 },
          ],
        },
      },
      { sig: "TPIC", v: { t: "fid" } },
      { sig: "PNAM", v: { t: "fid", p: "benign" }, p: "benign" },
      { sig: "CNAM", v: { t: "int", n: 1 } },
      { r: { sig: "TCLT", v: { t: "fid" } } },
      { sig: "DNAM", v: { t: "fid" } },
      {
        r: {
          g: [
            {
              sig: "TRDT",
              v: {
                t: "struct",
                m: [
                  { t: "int", n: 4 },
                  { t: "int", n: 4 },
                  { t: "bytes", n: 4 },
                  { t: "int", n: 1 },
                  { t: "bytes", n: 3 },
                  { t: "fid" },
                  { t: "int", n: 1 },
                  { t: "bytes", n: 3 },
                ],
              },
            },
            { sig: "NAM1", v: { t: "lstr" } },
            { sig: "NAM2", v: { t: "str" } },
            { sig: "NAM3", v: { t: "str" } },
            { sig: "SNAM", v: { t: "fid" } },
            { sig: "LNAM", v: { t: "fid" } },
          ],
        },
      },
      {
        r: {
          g: [
            {
              sig: "CTDA",
              v: {
                t: "struct",
                m: [
                  { t: "int", n: 1 },
                  { t: "bytes", n: 3, p: "ignore" },
                  { t: "raw" },
                  { t: "int", n: 2 },
                  { t: "bytes", n: 2, p: "ignore" },
                  { t: "raw" },
                  { t: "raw" },
                  { t: "int", n: 4 },
                  { t: "raw" },
                  { t: "int", n: 4 },
                ],
              },
            },
            { sig: "CIS1", v: { t: "str" } },
            { sig: "CIS2", v: { t: "str" } },
          ],
        },
      },
      {
        r: {
          g: [
            { sig: "SCHR", v: { t: "bytes", n: 0 } },
            { sig: "QNAM", v: { t: "fid" } },
            { sig: "NEXT", v: { t: "empty" } },
          ],
        },
      },
      { sig: "RNAM", v: { t: "lstr" } },
      { sig: "ANAM", v: { t: "fid" } },
      { sig: "TWAT", v: { t: "fid" } },
      { sig: "ONAM", v: { t: "fid" } },
    ],
    INGR: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "VMAD",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2, p: "ignore" },
            { t: "int", n: 2, p: "ignore" },
            {
              t: "array",
              e: {
                t: "struct",
                m: [
                  { t: "bytes", n: 0 },
                  { t: "int", n: 1 },
                  {
                    t: "array",
                    e: {
                      t: "struct",
                      m: [
                        { t: "bytes", n: 0 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "raw" },
                      ],
                    },
                    c: -2,
                    sorted: true,
                  },
                ],
              },
              c: -2,
              sorted: true,
            },
          ],
        },
      },
      {
        sig: "OBND",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
          ],
        },
      },
      { sig: "FULL", v: { t: "lstr" } },
      { sig: "KSIZ", v: { t: "int", n: 4, p: "benign" }, p: "benign" },
      { sig: "KWDA", v: { t: "array", e: { t: "fid" }, c: 0, sorted: true } },
      {
        g: [
          { sig: "MODL", v: { t: "str" } },
          { sig: "MODT", v: { t: "raw" } },
          {
            sig: "MODS",
            v: {
              t: "array",
              e: { t: "struct", m: [{ t: "bytes", n: 0 }, { t: "fid" }, { t: "int", n: 4 }] },
              c: -1,
              sorted: true,
            },
          },
        ],
      },
      {
        g: [
          { sig: "ICON", v: { t: "str" } },
          { sig: "MICO", v: { t: "str" } },
        ],
      },
      {
        g: [
          {
            sig: "DEST",
            v: {
              t: "struct",
              m: [
                { t: "int", n: 4 },
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "bytes", n: 2 },
              ],
            },
          },
          {
            r: {
              g: [
                {
                  sig: "DSTD",
                  v: {
                    t: "struct",
                    m: [
                      { t: "int", n: 1 },
                      { t: "int", n: 1 },
                      { t: "int", n: 1 },
                      { t: "int", n: 1 },
                      { t: "int", n: 4 },
                      { t: "fid" },
                      { t: "fid" },
                      { t: "int", n: 4 },
                    ],
                  },
                },
                {
                  g: [
                    { sig: "DMDL", v: { t: "str" } },
                    { sig: "DMDT", v: { t: "raw" } },
                    {
                      sig: "DMDS",
                      v: {
                        t: "array",
                        e: {
                          t: "struct",
                          m: [{ t: "bytes", n: 0 }, { t: "fid" }, { t: "int", n: 4 }],
                        },
                        c: -1,
                        sorted: true,
                      },
                    },
                  ],
                },
                { sig: "DSTF", v: { t: "empty" } },
              ],
            },
          },
        ],
      },
      { sig: "ETYP", v: { t: "fid" } },
      { sig: "YNAM", v: { t: "fid" } },
      { sig: "ZNAM", v: { t: "fid" } },
      {
        sig: "DATA",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 4 },
            { t: "float", d: 6, scale: 1 },
          ],
        },
      },
      {
        sig: "ENIT",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 4 },
            { t: "int", n: 4 },
          ],
        },
      },
      {
        r: {
          g: [
            { sig: "EFID", v: { t: "fid" } },
            {
              sig: "EFIT",
              v: {
                t: "struct",
                m: [
                  { t: "float", d: 6, scale: 1 },
                  { t: "int", n: 4 },
                  { t: "int", n: 4 },
                ],
              },
            },
            {
              r: {
                g: [
                  {
                    sig: "CTDA",
                    v: {
                      t: "struct",
                      m: [
                        { t: "int", n: 1 },
                        { t: "bytes", n: 3, p: "ignore" },
                        { t: "raw" },
                        { t: "int", n: 2 },
                        { t: "bytes", n: 2, p: "ignore" },
                        { t: "raw" },
                        { t: "raw" },
                        { t: "int", n: 4 },
                        { t: "raw" },
                        { t: "int", n: 4 },
                      ],
                    },
                  },
                  { sig: "CIS1", v: { t: "str" } },
                  { sig: "CIS2", v: { t: "str" } },
                ],
              },
            },
          ],
        },
      },
    ],
    KEYM: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "VMAD",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2, p: "ignore" },
            { t: "int", n: 2, p: "ignore" },
            {
              t: "array",
              e: {
                t: "struct",
                m: [
                  { t: "bytes", n: 0 },
                  { t: "int", n: 1 },
                  {
                    t: "array",
                    e: {
                      t: "struct",
                      m: [
                        { t: "bytes", n: 0 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "raw" },
                      ],
                    },
                    c: -2,
                    sorted: true,
                  },
                ],
              },
              c: -2,
              sorted: true,
            },
          ],
        },
      },
      {
        sig: "OBND",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
          ],
        },
      },
      { sig: "FULL", v: { t: "lstr" } },
      {
        g: [
          { sig: "MODL", v: { t: "str" } },
          { sig: "MODT", v: { t: "raw" } },
          {
            sig: "MODS",
            v: {
              t: "array",
              e: { t: "struct", m: [{ t: "bytes", n: 0 }, { t: "fid" }, { t: "int", n: 4 }] },
              c: -1,
              sorted: true,
            },
          },
        ],
      },
      {
        g: [
          { sig: "ICON", v: { t: "str" } },
          { sig: "MICO", v: { t: "str" } },
        ],
      },
      {
        g: [
          {
            sig: "DEST",
            v: {
              t: "struct",
              m: [
                { t: "int", n: 4 },
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "bytes", n: 2 },
              ],
            },
          },
          {
            r: {
              g: [
                {
                  sig: "DSTD",
                  v: {
                    t: "struct",
                    m: [
                      { t: "int", n: 1 },
                      { t: "int", n: 1 },
                      { t: "int", n: 1 },
                      { t: "int", n: 1 },
                      { t: "int", n: 4 },
                      { t: "fid" },
                      { t: "fid" },
                      { t: "int", n: 4 },
                    ],
                  },
                },
                {
                  g: [
                    { sig: "DMDL", v: { t: "str" } },
                    { sig: "DMDT", v: { t: "raw" } },
                    {
                      sig: "DMDS",
                      v: {
                        t: "array",
                        e: {
                          t: "struct",
                          m: [{ t: "bytes", n: 0 }, { t: "fid" }, { t: "int", n: 4 }],
                        },
                        c: -1,
                        sorted: true,
                      },
                    },
                  ],
                },
                { sig: "DSTF", v: { t: "empty" } },
              ],
            },
          },
        ],
      },
      { sig: "YNAM", v: { t: "fid" } },
      { sig: "ZNAM", v: { t: "fid" } },
      { sig: "KSIZ", v: { t: "int", n: 4, p: "benign" }, p: "benign" },
      { sig: "KWDA", v: { t: "array", e: { t: "fid" }, c: 0, sorted: true } },
      {
        sig: "DATA",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 4 },
            { t: "float", d: 6, scale: 1 },
          ],
        },
      },
    ],
    LAND: [
      { sig: "DATA", v: { t: "int", n: 4 } },
      {
        sig: "VNML",
        v: {
          t: "array",
          e: {
            t: "struct",
            m: [
              {
                t: "array",
                e: {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                  ],
                },
                c: 33,
                sorted: false,
              },
            ],
          },
          c: 33,
          sorted: false,
        },
      },
      {
        sig: "VHGT",
        v: {
          t: "struct",
          m: [
            { t: "float", d: 6, scale: 1 },
            {
              t: "array",
              e: { t: "struct", m: [{ t: "array", e: { t: "int", n: 1 }, c: 33, sorted: false }] },
              c: 33,
              sorted: false,
            },
            { t: "bytes", n: 3 },
          ],
        },
      },
      {
        sig: "VCLR",
        v: {
          t: "array",
          e: {
            t: "struct",
            m: [
              {
                t: "array",
                e: {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                  ],
                },
                c: 33,
                sorted: false,
              },
            ],
          },
          c: 33,
          sorted: false,
        },
      },
      {
        r: {
          g: [
            {
              g: [
                {
                  sig: "BTXT",
                  v: {
                    t: "struct",
                    m: [{ t: "fid" }, { t: "int", n: 1 }, { t: "bytes", n: 1 }, { t: "int", n: 2 }],
                  },
                },
              ],
            },
            {
              g: [
                {
                  sig: "ATXT",
                  v: {
                    t: "struct",
                    m: [{ t: "fid" }, { t: "int", n: 1 }, { t: "bytes", n: 1 }, { t: "int", n: 2 }],
                  },
                },
              ],
            },
          ],
          union: true,
        },
        sorted: true,
      },
      { r: { sig: "MPCD", v: { t: "bytes", n: 0 } } },
    ],
    LIGH: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "VMAD",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2, p: "ignore" },
            { t: "int", n: 2, p: "ignore" },
            {
              t: "array",
              e: {
                t: "struct",
                m: [
                  { t: "bytes", n: 0 },
                  { t: "int", n: 1 },
                  {
                    t: "array",
                    e: {
                      t: "struct",
                      m: [
                        { t: "bytes", n: 0 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "raw" },
                      ],
                    },
                    c: -2,
                    sorted: true,
                  },
                ],
              },
              c: -2,
              sorted: true,
            },
          ],
        },
      },
      {
        sig: "OBND",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
          ],
        },
      },
      {
        g: [
          { sig: "MODL", v: { t: "str" } },
          { sig: "MODT", v: { t: "raw" } },
          {
            sig: "MODS",
            v: {
              t: "array",
              e: { t: "struct", m: [{ t: "bytes", n: 0 }, { t: "fid" }, { t: "int", n: 4 }] },
              c: -1,
              sorted: true,
            },
          },
        ],
      },
      {
        g: [
          {
            sig: "DEST",
            v: {
              t: "struct",
              m: [
                { t: "int", n: 4 },
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "bytes", n: 2 },
              ],
            },
          },
          {
            r: {
              g: [
                {
                  sig: "DSTD",
                  v: {
                    t: "struct",
                    m: [
                      { t: "int", n: 1 },
                      { t: "int", n: 1 },
                      { t: "int", n: 1 },
                      { t: "int", n: 1 },
                      { t: "int", n: 4 },
                      { t: "fid" },
                      { t: "fid" },
                      { t: "int", n: 4 },
                    ],
                  },
                },
                {
                  g: [
                    { sig: "DMDL", v: { t: "str" } },
                    { sig: "DMDT", v: { t: "raw" } },
                    {
                      sig: "DMDS",
                      v: {
                        t: "array",
                        e: {
                          t: "struct",
                          m: [{ t: "bytes", n: 0 }, { t: "fid" }, { t: "int", n: 4 }],
                        },
                        c: -1,
                        sorted: true,
                      },
                    },
                  ],
                },
                { sig: "DSTF", v: { t: "empty" } },
              ],
            },
          },
        ],
      },
      { sig: "FULL", v: { t: "lstr" } },
      {
        g: [
          { sig: "ICON", v: { t: "str" } },
          { sig: "MICO", v: { t: "str" } },
        ],
      },
      {
        sig: "DATA",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            {
              t: "struct",
              m: [
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "bytes", n: 1 },
              ],
            },
            { t: "int", n: 4 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            {
              t: "struct",
              m: [
                { t: "float", d: 6, scale: 0.01 },
                { t: "float", d: 6, scale: 1 },
                { t: "float", d: 6, scale: 1 },
              ],
            },
            { t: "int", n: 4 },
            { t: "float", d: 6, scale: 1 },
          ],
        },
      },
      { sig: "FNAM", v: { t: "float", d: 6, scale: 1 } },
      { sig: "SNAM", v: { t: "fid" } },
      { sig: "LNAM", v: { t: "fid" } },
    ],
    LSCR: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        g: [
          { sig: "ICON", v: { t: "str" } },
          { sig: "MICO", v: { t: "str" } },
        ],
      },
      { sig: "DESC", v: { t: "lstr" } },
      {
        r: {
          g: [
            {
              sig: "CTDA",
              v: {
                t: "struct",
                m: [
                  { t: "int", n: 1 },
                  { t: "bytes", n: 3, p: "ignore" },
                  { t: "raw" },
                  { t: "int", n: 2 },
                  { t: "bytes", n: 2, p: "ignore" },
                  { t: "raw" },
                  { t: "raw" },
                  { t: "int", n: 4 },
                  { t: "raw" },
                  { t: "int", n: 4 },
                ],
              },
            },
            { sig: "CIS1", v: { t: "str" } },
            { sig: "CIS2", v: { t: "str" } },
          ],
        },
      },
      { sig: "NNAM", v: { t: "fid" } },
      { sig: "SNAM", v: { t: "float", d: 6, scale: 1 } },
      {
        sig: "RNAM",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
          ],
        },
      },
      {
        sig: "ONAM",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2 },
            { t: "int", n: 2 },
          ],
        },
      },
      {
        sig: "XNAM",
        v: {
          t: "struct",
          m: [
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
          ],
        },
      },
      { sig: "MOD2", v: { t: "str" } },
    ],
    LTEX: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      { sig: "TNAM", v: { t: "fid" } },
      { sig: "MNAM", v: { t: "fid" } },
      {
        sig: "HNAM",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 1 },
            { t: "int", n: 1 },
          ],
        },
      },
      { sig: "SNAM", v: { t: "int", n: 1 } },
      { r: { sig: "GNAM", v: { t: "fid" } }, sorted: true },
      { sig: "INAM", v: { t: "int", n: 4 } },
    ],
    LVLN: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "OBND",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
          ],
        },
      },
      { sig: "LVLD", v: { t: "int", n: 1 } },
      { sig: "LVLF", v: { t: "int", n: 1 } },
      { sig: "LVLG", v: { t: "fid" } },
      { sig: "LLCT", v: { t: "int", n: 1, p: "benign" }, p: "benign" },
      {
        r: {
          g: [
            {
              sig: "LVLO",
              v: {
                t: "struct",
                m: [
                  { t: "int", n: 2 },
                  { t: "bytes", n: 2, p: "ignore" },
                  { t: "fid" },
                  { t: "int", n: 2 },
                  { t: "bytes", n: 2, p: "ignore" },
                ],
              },
            },
            {
              sig: "COED",
              v: { t: "struct", m: [{ t: "fid" }, { t: "raw" }, { t: "float", d: 6, scale: 1 }] },
            },
          ],
        },
        sorted: true,
      },
      {
        g: [
          { sig: "MODL", v: { t: "str" } },
          { sig: "MODT", v: { t: "raw" } },
          {
            sig: "MODS",
            v: {
              t: "array",
              e: { t: "struct", m: [{ t: "bytes", n: 0 }, { t: "fid" }, { t: "int", n: 4 }] },
              c: -1,
              sorted: true,
            },
          },
        ],
      },
    ],
    LVLI: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "OBND",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
          ],
        },
      },
      { sig: "LVLD", v: { t: "int", n: 1 } },
      { sig: "LVLF", v: { t: "int", n: 1 } },
      { sig: "LVLG", v: { t: "fid" } },
      { sig: "LLCT", v: { t: "int", n: 1, p: "benign" }, p: "benign" },
      {
        r: {
          g: [
            {
              sig: "LVLO",
              v: {
                t: "struct",
                m: [
                  { t: "int", n: 2 },
                  { t: "bytes", n: 2, p: "ignore" },
                  { t: "fid" },
                  { t: "int", n: 2 },
                  { t: "bytes", n: 2, p: "ignore" },
                ],
              },
            },
            {
              sig: "COED",
              v: { t: "struct", m: [{ t: "fid" }, { t: "raw" }, { t: "float", d: 6, scale: 1 }] },
            },
          ],
        },
        sorted: true,
      },
    ],
    LVSP: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "OBND",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
          ],
        },
      },
      { sig: "LVLD", v: { t: "int", n: 1 } },
      { sig: "LVLF", v: { t: "int", n: 1 } },
      { sig: "LLCT", v: { t: "int", n: 1, p: "benign" }, p: "benign" },
      {
        r: {
          g: [
            {
              sig: "LVLO",
              v: {
                t: "struct",
                m: [
                  { t: "int", n: 2 },
                  { t: "bytes", n: 2, p: "ignore" },
                  { t: "fid" },
                  { t: "int", n: 2 },
                  { t: "bytes", n: 2, p: "ignore" },
                ],
              },
            },
          ],
        },
        sorted: true,
      },
    ],
    MGEF: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "VMAD",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2, p: "ignore" },
            { t: "int", n: 2, p: "ignore" },
            {
              t: "array",
              e: {
                t: "struct",
                m: [
                  { t: "bytes", n: 0 },
                  { t: "int", n: 1 },
                  {
                    t: "array",
                    e: {
                      t: "struct",
                      m: [
                        { t: "bytes", n: 0 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "raw" },
                      ],
                    },
                    c: -2,
                    sorted: true,
                  },
                ],
              },
              c: -2,
              sorted: true,
            },
          ],
        },
      },
      { sig: "FULL", v: { t: "lstr" } },
      { sig: "MDOB", v: { t: "fid" } },
      { sig: "KSIZ", v: { t: "int", n: 4, p: "benign" }, p: "benign" },
      { sig: "KWDA", v: { t: "array", e: { t: "fid" }, c: 0, sorted: true } },
      {
        g: [
          {
            sig: "DATA",
            v: {
              t: "struct",
              m: [
                { t: "int", n: 4 },
                { t: "float", d: 6, scale: 1 },
                { t: "raw" },
                { t: "int", n: 4 },
                { t: "int", n: 4 },
                { t: "int", n: 2 },
                { t: "bytes", n: 2 },
                { t: "fid" },
                { t: "float", d: 6, scale: 1 },
                { t: "fid" },
                { t: "fid" },
                { t: "int", n: 4 },
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 4 },
                    { t: "float", d: 6, scale: 1 },
                  ],
                },
                { t: "float", d: 6, scale: 1 },
                { t: "float", d: 6, scale: 1 },
                { t: "float", d: 6, scale: 1 },
                { t: "int", n: 4 },
                { t: "int", n: 4 },
                { t: "fid" },
                { t: "fid" },
                { t: "int", n: 4 },
                { t: "int", n: 4 },
                { t: "int", n: 4 },
                { t: "fid" },
                { t: "fid" },
                { t: "fid" },
                { t: "float", d: 6, scale: 1 },
                { t: "struct", m: [{ t: "fid" }, { t: "float", d: 6, scale: 1 }] },
                { t: "fid" },
                { t: "fid" },
                { t: "fid" },
                { t: "fid" },
                { t: "fid" },
                { t: "fid" },
                { t: "int", n: 4 },
                {
                  t: "struct",
                  m: [
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                  ],
                },
              ],
            },
          },
        ],
      },
      { r: { sig: "ESCE", v: { t: "fid" } }, sorted: true },
      {
        sig: "SNDD",
        v: {
          t: "array",
          e: { t: "struct", m: [{ t: "int", n: 4 }, { t: "fid" }] },
          c: 0,
          sorted: false,
        },
      },
      { sig: "DNAM", v: { t: "lstr" } },
      {
        r: {
          g: [
            {
              sig: "CTDA",
              v: {
                t: "struct",
                m: [
                  { t: "int", n: 1 },
                  { t: "bytes", n: 3, p: "ignore" },
                  { t: "raw" },
                  { t: "int", n: 2 },
                  { t: "bytes", n: 2, p: "ignore" },
                  { t: "raw" },
                  { t: "raw" },
                  { t: "int", n: 4 },
                  { t: "raw" },
                  { t: "int", n: 4 },
                ],
              },
            },
            { sig: "CIS1", v: { t: "str" } },
            { sig: "CIS2", v: { t: "str" } },
          ],
        },
      },
    ],
    MISC: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "VMAD",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2, p: "ignore" },
            { t: "int", n: 2, p: "ignore" },
            {
              t: "array",
              e: {
                t: "struct",
                m: [
                  { t: "bytes", n: 0 },
                  { t: "int", n: 1 },
                  {
                    t: "array",
                    e: {
                      t: "struct",
                      m: [
                        { t: "bytes", n: 0 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "raw" },
                      ],
                    },
                    c: -2,
                    sorted: true,
                  },
                ],
              },
              c: -2,
              sorted: true,
            },
          ],
        },
      },
      {
        sig: "OBND",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
          ],
        },
      },
      { sig: "FULL", v: { t: "lstr" } },
      {
        g: [
          { sig: "MODL", v: { t: "str" } },
          { sig: "MODT", v: { t: "raw" } },
          {
            sig: "MODS",
            v: {
              t: "array",
              e: { t: "struct", m: [{ t: "bytes", n: 0 }, { t: "fid" }, { t: "int", n: 4 }] },
              c: -1,
              sorted: true,
            },
          },
        ],
      },
      {
        g: [
          { sig: "ICON", v: { t: "str" } },
          { sig: "MICO", v: { t: "str" } },
        ],
      },
      {
        g: [
          {
            sig: "DEST",
            v: {
              t: "struct",
              m: [
                { t: "int", n: 4 },
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "bytes", n: 2 },
              ],
            },
          },
          {
            r: {
              g: [
                {
                  sig: "DSTD",
                  v: {
                    t: "struct",
                    m: [
                      { t: "int", n: 1 },
                      { t: "int", n: 1 },
                      { t: "int", n: 1 },
                      { t: "int", n: 1 },
                      { t: "int", n: 4 },
                      { t: "fid" },
                      { t: "fid" },
                      { t: "int", n: 4 },
                    ],
                  },
                },
                {
                  g: [
                    { sig: "DMDL", v: { t: "str" } },
                    { sig: "DMDT", v: { t: "raw" } },
                    {
                      sig: "DMDS",
                      v: {
                        t: "array",
                        e: {
                          t: "struct",
                          m: [{ t: "bytes", n: 0 }, { t: "fid" }, { t: "int", n: 4 }],
                        },
                        c: -1,
                        sorted: true,
                      },
                    },
                  ],
                },
                { sig: "DSTF", v: { t: "empty" } },
              ],
            },
          },
        ],
      },
      { sig: "YNAM", v: { t: "fid" } },
      { sig: "ZNAM", v: { t: "fid" } },
      { sig: "KSIZ", v: { t: "int", n: 4, p: "benign" }, p: "benign" },
      { sig: "KWDA", v: { t: "array", e: { t: "fid" }, c: 0, sorted: true } },
      {
        sig: "DATA",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 4 },
            { t: "float", d: 6, scale: 1 },
          ],
        },
      },
    ],
    APPA: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "VMAD",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2, p: "ignore" },
            { t: "int", n: 2, p: "ignore" },
            {
              t: "array",
              e: {
                t: "struct",
                m: [
                  { t: "bytes", n: 0 },
                  { t: "int", n: 1 },
                  {
                    t: "array",
                    e: {
                      t: "struct",
                      m: [
                        { t: "bytes", n: 0 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "raw" },
                      ],
                    },
                    c: -2,
                    sorted: true,
                  },
                ],
              },
              c: -2,
              sorted: true,
            },
          ],
        },
      },
      {
        sig: "OBND",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
          ],
        },
      },
      { sig: "FULL", v: { t: "lstr" } },
      {
        g: [
          { sig: "MODL", v: { t: "str" } },
          { sig: "MODT", v: { t: "raw" } },
          {
            sig: "MODS",
            v: {
              t: "array",
              e: { t: "struct", m: [{ t: "bytes", n: 0 }, { t: "fid" }, { t: "int", n: 4 }] },
              c: -1,
              sorted: true,
            },
          },
        ],
      },
      {
        g: [
          { sig: "ICON", v: { t: "str" } },
          { sig: "MICO", v: { t: "str" } },
        ],
      },
      {
        g: [
          {
            sig: "DEST",
            v: {
              t: "struct",
              m: [
                { t: "int", n: 4 },
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "bytes", n: 2 },
              ],
            },
          },
          {
            r: {
              g: [
                {
                  sig: "DSTD",
                  v: {
                    t: "struct",
                    m: [
                      { t: "int", n: 1 },
                      { t: "int", n: 1 },
                      { t: "int", n: 1 },
                      { t: "int", n: 1 },
                      { t: "int", n: 4 },
                      { t: "fid" },
                      { t: "fid" },
                      { t: "int", n: 4 },
                    ],
                  },
                },
                {
                  g: [
                    { sig: "DMDL", v: { t: "str" } },
                    { sig: "DMDT", v: { t: "raw" } },
                    {
                      sig: "DMDS",
                      v: {
                        t: "array",
                        e: {
                          t: "struct",
                          m: [{ t: "bytes", n: 0 }, { t: "fid" }, { t: "int", n: 4 }],
                        },
                        c: -1,
                        sorted: true,
                      },
                    },
                  ],
                },
                { sig: "DSTF", v: { t: "empty" } },
              ],
            },
          },
        ],
      },
      { sig: "YNAM", v: { t: "fid" } },
      { sig: "ZNAM", v: { t: "fid" } },
      { sig: "QUAL", v: { t: "int", n: 4 } },
      { sig: "DESC", v: { t: "lstr" } },
      {
        sig: "DATA",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 4 },
            { t: "float", d: 6, scale: 1 },
          ],
        },
      },
    ],
    COBJ: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      { sig: "COCT", v: { t: "int", n: 4, p: "benign" }, p: "benign" },
      {
        r: {
          g: [
            { sig: "CNTO", v: { t: "struct", m: [{ t: "fid" }, { t: "int", n: 4 }] } },
            {
              sig: "COED",
              v: { t: "struct", m: [{ t: "fid" }, { t: "raw" }, { t: "float", d: 6, scale: 1 }] },
            },
          ],
        },
        sorted: true,
      },
      {
        r: {
          g: [
            {
              sig: "CTDA",
              v: {
                t: "struct",
                m: [
                  { t: "int", n: 1 },
                  { t: "bytes", n: 3, p: "ignore" },
                  { t: "raw" },
                  { t: "int", n: 2 },
                  { t: "bytes", n: 2, p: "ignore" },
                  { t: "raw" },
                  { t: "raw" },
                  { t: "int", n: 4 },
                  { t: "raw" },
                  { t: "int", n: 4 },
                ],
              },
            },
            { sig: "CIS1", v: { t: "str" } },
            { sig: "CIS2", v: { t: "str" } },
          ],
        },
      },
      { sig: "CNAM", v: { t: "fid" } },
      { sig: "BNAM", v: { t: "fid" } },
      { sig: "NAM1", v: { t: "int", n: 2 } },
    ],
    NPC_: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "VMAD",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2, p: "ignore" },
            { t: "int", n: 2, p: "ignore" },
            {
              t: "array",
              e: {
                t: "struct",
                m: [
                  { t: "bytes", n: 0 },
                  { t: "int", n: 1 },
                  {
                    t: "array",
                    e: {
                      t: "struct",
                      m: [
                        { t: "bytes", n: 0 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "raw" },
                      ],
                    },
                    c: -2,
                    sorted: true,
                  },
                ],
              },
              c: -2,
              sorted: true,
            },
          ],
        },
      },
      {
        sig: "OBND",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
          ],
        },
      },
      {
        sig: "ACBS",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 4 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "raw" },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2, p: "ignore" },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
          ],
        },
      },
      {
        r: { sig: "SNAM", v: { t: "struct", m: [{ t: "fid" }, { t: "int", n: 1 }, { t: "raw" }] } },
        sorted: true,
      },
      { sig: "INAM", v: { t: "fid" } },
      { sig: "VTCK", v: { t: "fid" } },
      { sig: "TPLT", v: { t: "fid" } },
      { sig: "RNAM", v: { t: "fid" } },
      { sig: "SPCT", v: { t: "int", n: 4, p: "benign" }, p: "benign" },
      { r: { sig: "SPLO", v: { t: "fid" } }, sorted: true },
      {
        g: [
          {
            sig: "DEST",
            v: {
              t: "struct",
              m: [
                { t: "int", n: 4 },
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "bytes", n: 2 },
              ],
            },
          },
          {
            r: {
              g: [
                {
                  sig: "DSTD",
                  v: {
                    t: "struct",
                    m: [
                      { t: "int", n: 1 },
                      { t: "int", n: 1 },
                      { t: "int", n: 1 },
                      { t: "int", n: 1 },
                      { t: "int", n: 4 },
                      { t: "fid" },
                      { t: "fid" },
                      { t: "int", n: 4 },
                    ],
                  },
                },
                {
                  g: [
                    { sig: "DMDL", v: { t: "str" } },
                    { sig: "DMDT", v: { t: "raw" } },
                    {
                      sig: "DMDS",
                      v: {
                        t: "array",
                        e: {
                          t: "struct",
                          m: [{ t: "bytes", n: 0 }, { t: "fid" }, { t: "int", n: 4 }],
                        },
                        c: -1,
                        sorted: true,
                      },
                    },
                  ],
                },
                { sig: "DSTF", v: { t: "empty" } },
              ],
            },
          },
        ],
      },
      { sig: "WNAM", v: { t: "fid" } },
      { sig: "ANAM", v: { t: "fid" } },
      { sig: "ATKR", v: { t: "fid" } },
      {
        r: {
          g: [
            {
              sig: "ATKD",
              v: {
                t: "struct",
                m: [
                  { t: "float", d: 6, scale: 1 },
                  { t: "float", d: 6, scale: 1 },
                  { t: "fid" },
                  { t: "int", n: 4 },
                  { t: "float", d: 6, scale: 1 },
                  { t: "float", d: 6, scale: 1 },
                  { t: "float", d: 6, scale: 1 },
                  { t: "fid" },
                  { t: "float", d: 6, scale: 1 },
                  { t: "float", d: 6, scale: 1 },
                  { t: "float", d: 6, scale: 1 },
                ],
              },
            },
            { sig: "ATKE", v: { t: "str" } },
          ],
        },
        sorted: true,
      },
      { sig: "SPOR", v: { t: "fid" } },
      { sig: "OCOR", v: { t: "fid" } },
      { sig: "GWOR", v: { t: "fid" } },
      { sig: "ECOR", v: { t: "fid" } },
      { sig: "PRKZ", v: { t: "int", n: 4, p: "benign" }, p: "benign" },
      {
        r: {
          sig: "PRKR",
          v: {
            t: "struct",
            m: [{ t: "fid" }, { t: "int", n: 1 }, { t: "bytes", n: 3, p: "ignore" }],
          },
        },
        sorted: true,
      },
      { sig: "COCT", v: { t: "int", n: 4, p: "benign" }, p: "benign" },
      {
        r: {
          g: [
            { sig: "CNTO", v: { t: "struct", m: [{ t: "fid" }, { t: "int", n: 4 }] } },
            {
              sig: "COED",
              v: { t: "struct", m: [{ t: "fid" }, { t: "raw" }, { t: "float", d: 6, scale: 1 }] },
            },
          ],
        },
        sorted: true,
      },
      {
        sig: "AIDT",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            {
              t: "struct",
              m: [
                { t: "int", n: 1 },
                { t: "int", n: 1, p: "ignore" },
                { t: "int", n: 4 },
                { t: "int", n: 4 },
                { t: "int", n: 4 },
              ],
            },
          ],
        },
      },
      { r: { sig: "PKID", v: { t: "fid" } } },
      { sig: "KSIZ", v: { t: "int", n: 4, p: "benign" }, p: "benign" },
      { sig: "KWDA", v: { t: "array", e: { t: "fid" }, c: 0, sorted: true } },
      { sig: "CNAM", v: { t: "fid" } },
      { sig: "FULL", v: { t: "lstr" } },
      { sig: "SHRT", v: { t: "lstr" } },
      { sig: "DATA", v: { t: "empty" } },
      {
        sig: "DNAM",
        v: {
          t: "struct",
          m: [
            { t: "array", e: { t: "int", n: 1 }, c: 18, sorted: false },
            { t: "array", e: { t: "int", n: 1 }, c: 18, sorted: false },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "bytes", n: 2, p: "ignore" },
            { t: "float", d: 6, scale: 1 },
            { t: "int", n: 1 },
            { t: "bytes", n: 3, p: "ignore" },
          ],
        },
      },
      { r: { sig: "PNAM", v: { t: "fid" } }, sorted: true },
      { sig: "HCLF", v: { t: "fid" } },
      { sig: "ZNAM", v: { t: "fid" } },
      { sig: "GNAM", v: { t: "fid" } },
      { sig: "NAM5", v: { t: "bytes", n: 0 } },
      { sig: "NAM6", v: { t: "float", d: 6, scale: 1 } },
      { sig: "NAM7", v: { t: "float", d: 6, scale: 1 } },
      { sig: "NAM8", v: { t: "int", n: 4 } },
      {
        r: {
          g: [
            { sig: "CSDT", v: { t: "int", n: 4 } },
            {
              r: {
                g: [
                  { sig: "CSDI", v: { t: "fid" } },
                  { sig: "CSDC", v: { t: "int", n: 1 } },
                ],
              },
              sorted: true,
            },
          ],
        },
        sorted: true,
      },
      { sig: "CSCR", v: { t: "fid" } },
      { sig: "DOFT", v: { t: "fid" } },
      { sig: "SOFT", v: { t: "fid" } },
      { sig: "DPLT", v: { t: "fid" } },
      { sig: "CRIF", v: { t: "fid" } },
      { sig: "FTST", v: { t: "fid" } },
      {
        sig: "QNAM",
        v: {
          t: "struct",
          m: [
            { t: "float", d: 0, scale: 255 },
            { t: "float", d: 0, scale: 255 },
            { t: "float", d: 0, scale: 255 },
          ],
        },
      },
      {
        sig: "NAM9",
        v: {
          t: "struct",
          m: [
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
          ],
        },
      },
      {
        sig: "NAMA",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            { t: "int", n: 4 },
          ],
        },
      },
      {
        r: {
          g: [
            { sig: "TINI", v: { t: "int", n: 2 } },
            {
              sig: "TINC",
              v: {
                t: "struct",
                m: [
                  { t: "int", n: 1 },
                  { t: "int", n: 1 },
                  { t: "int", n: 1 },
                  { t: "int", n: 1 },
                ],
              },
            },
            { sig: "TINV", v: { t: "int", n: 4 } },
            { sig: "TIAS", v: { t: "int", n: 2 } },
          ],
        },
        sorted: true,
      },
    ],
    PACK: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "VMAD",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2, p: "ignore" },
            { t: "int", n: 2, p: "ignore" },
            {
              t: "array",
              e: {
                t: "struct",
                m: [
                  { t: "bytes", n: 0 },
                  { t: "int", n: 1 },
                  {
                    t: "array",
                    e: {
                      t: "struct",
                      m: [
                        { t: "bytes", n: 0 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "raw" },
                      ],
                    },
                    c: -2,
                    sorted: true,
                  },
                ],
              },
              c: -2,
              sorted: true,
            },
            {
              t: "struct",
              m: [
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "bytes", n: 0 },
                {
                  t: "array",
                  e: {
                    t: "struct",
                    m: [
                      { t: "int", n: 1 },
                      { t: "bytes", n: 0 },
                      { t: "bytes", n: 0 },
                    ],
                  },
                  c: 0,
                  sorted: false,
                },
              ],
            },
          ],
        },
      },
      {
        sig: "PKDT",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 4 },
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "bytes", n: 1 },
            { t: "int", n: 2 },
            { t: "bytes", n: 2 },
          ],
        },
      },
      {
        sig: "PSDT",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "bytes", n: 3, p: "ignore" },
            { t: "int", n: 4 },
          ],
        },
      },
      {
        r: {
          g: [
            {
              sig: "CTDA",
              v: {
                t: "struct",
                m: [
                  { t: "int", n: 1 },
                  { t: "bytes", n: 3, p: "ignore" },
                  { t: "raw" },
                  { t: "int", n: 2 },
                  { t: "bytes", n: 2, p: "ignore" },
                  { t: "raw" },
                  { t: "raw" },
                  { t: "int", n: 4 },
                  { t: "raw" },
                  { t: "int", n: 4 },
                ],
              },
            },
            { sig: "CIS1", v: { t: "str" } },
            { sig: "CIS2", v: { t: "str" } },
          ],
        },
      },
      {
        g: [
          { sig: "IDLF", v: { t: "int", n: 1 } },
          {
            sig: "IDLC",
            v: {
              t: "struct",
              m: [
                { t: "int", n: 1, p: "benign" },
                { t: "bytes", n: 3 },
              ],
            },
          },
          { sig: "IDLT", v: { t: "float", d: 6, scale: 1 } },
          { sig: "IDLA", v: { t: "array", e: { t: "fid" }, c: 0, sorted: false } },
          { sig: "IDLB", v: { t: "bytes", n: 4, p: "ignore" }, p: "ignore" },
        ],
      },
      { sig: "CNAM", v: { t: "fid" } },
      { sig: "QNAM", v: { t: "fid" } },
      {
        sig: "PKCU",
        v: { t: "struct", m: [{ t: "int", n: 4 }, { t: "fid" }, { t: "int", n: 4 }] },
      },
      {
        g: [
          {
            r: {
              g: [
                { sig: "ANAM", v: { t: "str" } },
                { sig: "CNAM", v: { t: "raw" } },
                { sig: "BNAM", v: { t: "bytes", n: 0 } },
                { r: { sig: "PDTO", v: { t: "struct", m: [{ t: "int", n: 4 }, { t: "raw" }] } } },
                {
                  sig: "PLDT",
                  v: { t: "struct", m: [{ t: "int", n: 4 }, { t: "raw" }, { t: "int", n: 4 }] },
                },
                {
                  sig: "PTDA",
                  v: {
                    t: "struct",
                    m: [{ t: "struct", m: [{ t: "int", n: 4 }, { t: "raw" }, { t: "int", n: 4 }] }],
                  },
                },
                { sig: "TPIC", v: { t: "bytes", n: 0 } },
              ],
            },
          },
          {
            r: {
              g: [
                { sig: "UNAM", v: { t: "int", n: 1 } },
                { sig: "BNAM", v: { t: "str" } },
                { sig: "PNAM", v: { t: "int", n: 4 } },
              ],
            },
          },
        ],
      },
      { sig: "XNAM", v: { t: "bytes", n: 0 } },
      {
        g: [
          {
            r: {
              g: [
                { sig: "ANAM", v: { t: "str" } },
                { sig: "CITC", v: { t: "int", n: 4, p: "benign" }, p: "benign" },
                {
                  r: {
                    g: [
                      {
                        sig: "CTDA",
                        v: {
                          t: "struct",
                          m: [
                            { t: "int", n: 1 },
                            { t: "bytes", n: 3, p: "ignore" },
                            { t: "raw" },
                            { t: "int", n: 2 },
                            { t: "bytes", n: 2, p: "ignore" },
                            { t: "raw" },
                            { t: "raw" },
                            { t: "int", n: 4 },
                            { t: "raw" },
                            { t: "int", n: 4 },
                          ],
                        },
                      },
                      { sig: "CIS1", v: { t: "str" } },
                      { sig: "CIS2", v: { t: "str" } },
                    ],
                  },
                },
                {
                  sig: "PRCB",
                  v: {
                    t: "struct",
                    m: [
                      { t: "int", n: 4 },
                      { t: "int", n: 4 },
                    ],
                  },
                },
                { sig: "PNAM", v: { t: "str" } },
                { sig: "FNAM", v: { t: "int", n: 4 } },
                { r: { sig: "PKC2", v: { t: "int", n: 1 } } },
                {
                  r: {
                    sig: "PFO2",
                    v: {
                      t: "struct",
                      m: [
                        { t: "int", n: 4 },
                        { t: "int", n: 4 },
                        { t: "int", n: 2 },
                        { t: "int", n: 2 },
                        { t: "int", n: 1 },
                        { t: "bytes", n: 3 },
                      ],
                    },
                  },
                },
                { r: { sig: "PFOR", v: { t: "bytes", n: 0 } } },
              ],
            },
          },
        ],
      },
      {
        r: {
          g: [
            { sig: "UNAM", v: { t: "int", n: 1 } },
            { sig: "BNAM", v: { t: "str" } },
            { sig: "PNAM", v: { t: "int", n: 4 } },
          ],
        },
      },
      {
        g: [
          { sig: "POBA", v: { t: "empty" } },
          { sig: "INAM", v: { t: "fid" } },
          { sig: "SCHR", v: { t: "bytes", n: 0, p: "ignore" }, p: "ignore" },
          { sig: "SCTX", v: { t: "bytes", n: 0, p: "ignore" }, p: "ignore" },
          { sig: "QNAM", v: { t: "bytes", n: 0, p: "ignore" }, p: "ignore" },
          { sig: "TNAM", v: { t: "bytes", n: 0, p: "ignore" }, p: "ignore" },
          { r: { sig: "PDTO", v: { t: "struct", m: [{ t: "int", n: 4 }, { t: "raw" }] } } },
        ],
      },
      {
        g: [
          { sig: "POEA", v: { t: "empty" } },
          { sig: "INAM", v: { t: "fid" } },
          { sig: "SCHR", v: { t: "bytes", n: 0, p: "ignore" }, p: "ignore" },
          { sig: "SCTX", v: { t: "bytes", n: 0, p: "ignore" }, p: "ignore" },
          { sig: "QNAM", v: { t: "bytes", n: 0, p: "ignore" }, p: "ignore" },
          { sig: "TNAM", v: { t: "bytes", n: 0, p: "ignore" }, p: "ignore" },
          { r: { sig: "PDTO", v: { t: "struct", m: [{ t: "int", n: 4 }, { t: "raw" }] } } },
        ],
      },
      {
        g: [
          { sig: "POCA", v: { t: "empty" } },
          { sig: "INAM", v: { t: "fid" } },
          { sig: "SCHR", v: { t: "bytes", n: 0, p: "ignore" }, p: "ignore" },
          { sig: "SCDA", v: { t: "bytes", n: 0, p: "ignore" }, p: "ignore" },
          { sig: "SCTX", v: { t: "bytes", n: 0, p: "ignore" }, p: "ignore" },
          { sig: "QNAM", v: { t: "bytes", n: 0, p: "ignore" }, p: "ignore" },
          { sig: "TNAM", v: { t: "bytes", n: 0, p: "ignore" }, p: "ignore" },
          { r: { sig: "PDTO", v: { t: "struct", m: [{ t: "int", n: 4 }, { t: "raw" }] } } },
        ],
      },
    ],
    QUST: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "VMAD",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2, p: "ignore" },
            { t: "int", n: 2, p: "ignore" },
            {
              t: "array",
              e: {
                t: "struct",
                m: [
                  { t: "bytes", n: 0 },
                  { t: "int", n: 1 },
                  {
                    t: "array",
                    e: {
                      t: "struct",
                      m: [
                        { t: "bytes", n: 0 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "raw" },
                      ],
                    },
                    c: -2,
                    sorted: true,
                  },
                ],
              },
              c: -2,
              sorted: true,
            },
            {
              t: "struct",
              m: [
                { t: "int", n: 1 },
                { t: "int", n: 2, p: "benign" },
                { t: "bytes", n: 0 },
                {
                  t: "array",
                  e: {
                    t: "struct",
                    m: [
                      { t: "int", n: 2 },
                      { t: "int", n: 2 },
                      { t: "int", n: 4 },
                      { t: "int", n: 1 },
                      { t: "bytes", n: 0 },
                      { t: "bytes", n: 0 },
                    ],
                  },
                  c: 0,
                  sorted: true,
                },
              ],
            },
            {
              t: "array",
              e: {
                t: "struct",
                m: [
                  { t: "raw" },
                  { t: "int", n: 2, p: "ignore" },
                  { t: "int", n: 2, p: "ignore" },
                  {
                    t: "array",
                    e: {
                      t: "struct",
                      m: [
                        { t: "bytes", n: 0 },
                        { t: "int", n: 1 },
                        {
                          t: "array",
                          e: {
                            t: "struct",
                            m: [
                              { t: "bytes", n: 0 },
                              { t: "int", n: 1 },
                              { t: "int", n: 1 },
                              { t: "raw" },
                            ],
                          },
                          c: -2,
                          sorted: true,
                        },
                      ],
                    },
                    c: -2,
                    sorted: true,
                  },
                ],
              },
              c: -2,
              sorted: true,
            },
          ],
        },
      },
      { sig: "FULL", v: { t: "lstr" } },
      {
        sig: "DNAM",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2 },
            { t: "int", n: 1 },
            { t: "int", n: 1, p: "ignore" },
            { t: "bytes", n: 4 },
            { t: "int", n: 4 },
          ],
        },
      },
      { sig: "ENAM", v: { t: "bytes", n: 4 } },
      { r: { sig: "QTGL", v: { t: "fid" } } },
      { sig: "FLTR", v: { t: "str" } },
      {
        g: [
          {
            r: {
              g: [
                {
                  sig: "CTDA",
                  v: {
                    t: "struct",
                    m: [
                      { t: "int", n: 1 },
                      { t: "bytes", n: 3, p: "ignore" },
                      { t: "raw" },
                      { t: "int", n: 2 },
                      { t: "bytes", n: 2, p: "ignore" },
                      { t: "raw" },
                      { t: "raw" },
                      { t: "int", n: 4 },
                      { t: "raw" },
                      { t: "int", n: 4 },
                    ],
                  },
                },
                { sig: "CIS1", v: { t: "str" } },
                { sig: "CIS2", v: { t: "str" } },
              ],
            },
          },
        ],
      },
      { sig: "NEXT", v: { t: "empty" } },
      {
        r: {
          g: [
            {
              sig: "CTDA",
              v: {
                t: "struct",
                m: [
                  { t: "int", n: 1 },
                  { t: "bytes", n: 3, p: "ignore" },
                  { t: "raw" },
                  { t: "int", n: 2 },
                  { t: "bytes", n: 2, p: "ignore" },
                  { t: "raw" },
                  { t: "raw" },
                  { t: "int", n: 4 },
                  { t: "raw" },
                  { t: "int", n: 4 },
                ],
              },
            },
            { sig: "CIS1", v: { t: "str" } },
            { sig: "CIS2", v: { t: "str" } },
          ],
        },
      },
      {
        r: {
          g: [
            {
              sig: "INDX",
              v: {
                t: "struct",
                m: [
                  { t: "int", n: 2 },
                  { t: "int", n: 1 },
                  { t: "int", n: 1 },
                ],
              },
            },
            {
              r: {
                g: [
                  { sig: "QSDT", v: { t: "int", n: 1 } },
                  {
                    r: {
                      g: [
                        {
                          sig: "CTDA",
                          v: {
                            t: "struct",
                            m: [
                              { t: "int", n: 1 },
                              { t: "bytes", n: 3, p: "ignore" },
                              { t: "raw" },
                              { t: "int", n: 2 },
                              { t: "bytes", n: 2, p: "ignore" },
                              { t: "raw" },
                              { t: "raw" },
                              { t: "int", n: 4 },
                              { t: "raw" },
                              { t: "int", n: 4 },
                            ],
                          },
                        },
                        { sig: "CIS1", v: { t: "str" } },
                        { sig: "CIS2", v: { t: "str" } },
                      ],
                    },
                  },
                  { sig: "CNAM", v: { t: "lstr" } },
                  { sig: "NAM0", v: { t: "fid" } },
                  { sig: "SCHR", v: { t: "bytes", n: 0, p: "ignore" }, p: "ignore" },
                  { sig: "SCTX", v: { t: "bytes", n: 0, p: "ignore" }, p: "ignore" },
                  { sig: "QNAM", v: { t: "bytes", n: 0, p: "ignore" }, p: "ignore" },
                ],
              },
            },
          ],
        },
        sorted: true,
      },
      {
        r: {
          g: [
            { sig: "QOBJ", v: { t: "int", n: 2 } },
            { sig: "FNAM", v: { t: "int", n: 4 } },
            { sig: "NNAM", v: { t: "lstr" } },
            {
              r: {
                g: [
                  {
                    sig: "QSTA",
                    v: {
                      t: "struct",
                      m: [
                        { t: "int", n: 4 },
                        { t: "int", n: 1 },
                        { t: "bytes", n: 3 },
                      ],
                    },
                  },
                  {
                    r: {
                      g: [
                        {
                          sig: "CTDA",
                          v: {
                            t: "struct",
                            m: [
                              { t: "int", n: 1 },
                              { t: "bytes", n: 3, p: "ignore" },
                              { t: "raw" },
                              { t: "int", n: 2 },
                              { t: "bytes", n: 2, p: "ignore" },
                              { t: "raw" },
                              { t: "raw" },
                              { t: "int", n: 4 },
                              { t: "raw" },
                              { t: "int", n: 4 },
                            ],
                          },
                        },
                        { sig: "CIS1", v: { t: "str" } },
                        { sig: "CIS2", v: { t: "str" } },
                      ],
                    },
                  },
                ],
              },
            },
          ],
        },
        sorted: true,
      },
      { sig: "ANAM", v: { t: "int", n: 4 } },
      {
        r: {
          g: [
            {
              g: [
                { sig: "ALST", v: { t: "int", n: 4 } },
                { sig: "ALID", v: { t: "str" } },
                {
                  sig: "FNAM",
                  v: {
                    t: "struct",
                    m: [
                      { t: "int", n: 2 },
                      { t: "int", n: 2 },
                    ],
                  },
                },
                { sig: "ALFI", v: { t: "int", n: 4 } },
                { sig: "ALFL", v: { t: "fid" } },
                { sig: "ALFR", v: { t: "fid" } },
                { sig: "ALUA", v: { t: "fid" } },
                {
                  g: [
                    { sig: "ALFA", v: { t: "int", n: 4 } },
                    { sig: "KNAM", v: { t: "fid" } },
                    { sig: "ALRT", v: { t: "fid" } },
                  ],
                },
                {
                  g: [
                    { sig: "ALEQ", v: { t: "fid" } },
                    { sig: "ALEA", v: { t: "int", n: 4 } },
                  ],
                },
                {
                  g: [
                    { sig: "ALCO", v: { t: "fid" } },
                    {
                      sig: "ALCA",
                      v: {
                        t: "struct",
                        m: [
                          { t: "int", n: 2 },
                          { t: "int", n: 2 },
                        ],
                      },
                    },
                    { sig: "ALCL", v: { t: "int", n: 4 } },
                  ],
                },
                {
                  g: [
                    { sig: "ALNA", v: { t: "int", n: 4 } },
                    { sig: "ALNT", v: { t: "int", n: 4 } },
                  ],
                },
                {
                  g: [
                    { sig: "ALFE", v: { t: "bytes", n: 4 } },
                    { sig: "ALFD", v: { t: "bytes", n: 0 } },
                  ],
                },
                {
                  r: {
                    g: [
                      {
                        sig: "CTDA",
                        v: {
                          t: "struct",
                          m: [
                            { t: "int", n: 1 },
                            { t: "bytes", n: 3, p: "ignore" },
                            { t: "raw" },
                            { t: "int", n: 2 },
                            { t: "bytes", n: 2, p: "ignore" },
                            { t: "raw" },
                            { t: "raw" },
                            { t: "int", n: 4 },
                            { t: "raw" },
                            { t: "int", n: 4 },
                          ],
                        },
                      },
                      { sig: "CIS1", v: { t: "str" } },
                      { sig: "CIS2", v: { t: "str" } },
                    ],
                  },
                },
                { sig: "KSIZ", v: { t: "int", n: 4, p: "benign" }, p: "benign" },
                { sig: "KWDA", v: { t: "array", e: { t: "fid" }, c: 0, sorted: true } },
                { sig: "COCT", v: { t: "int", n: 4, p: "benign" }, p: "benign" },
                {
                  r: {
                    g: [
                      { sig: "CNTO", v: { t: "struct", m: [{ t: "fid" }, { t: "int", n: 4 }] } },
                      {
                        sig: "COED",
                        v: {
                          t: "struct",
                          m: [{ t: "fid" }, { t: "raw" }, { t: "float", d: 6, scale: 1 }],
                        },
                      },
                    ],
                  },
                  sorted: true,
                },
                { sig: "SPOR", v: { t: "fid" } },
                { sig: "OCOR", v: { t: "fid" } },
                { sig: "GWOR", v: { t: "fid" } },
                { sig: "ECOR", v: { t: "fid" } },
                { sig: "ALDN", v: { t: "fid" } },
                { r: { sig: "ALSP", v: { t: "fid" } } },
                { r: { sig: "ALFC", v: { t: "fid" } } },
                { r: { sig: "ALPC", v: { t: "fid" } } },
                { sig: "VTCK", v: { t: "fid" } },
                { sig: "ALED", v: { t: "empty" } },
              ],
            },
            {
              g: [
                { sig: "ALLS", v: { t: "int", n: 4 } },
                { sig: "ALID", v: { t: "str" } },
                {
                  sig: "FNAM",
                  v: {
                    t: "struct",
                    m: [
                      { t: "int", n: 2 },
                      { t: "int", n: 2 },
                    ],
                  },
                },
                { sig: "ALFI", v: { t: "int", n: 4 } },
                { sig: "ALFL", v: { t: "fid" } },
                { sig: "ALFR", v: { t: "fid" } },
                { sig: "ALUA", v: { t: "fid" } },
                {
                  g: [
                    { sig: "ALFA", v: { t: "int", n: 4 } },
                    { sig: "KNAM", v: { t: "fid" } },
                    { sig: "ALRT", v: { t: "fid" } },
                  ],
                },
                {
                  g: [
                    { sig: "ALEQ", v: { t: "fid" } },
                    { sig: "ALEA", v: { t: "int", n: 4 } },
                  ],
                },
                {
                  g: [
                    { sig: "ALCO", v: { t: "fid" } },
                    {
                      sig: "ALCA",
                      v: {
                        t: "struct",
                        m: [
                          { t: "int", n: 2 },
                          { t: "int", n: 2 },
                        ],
                      },
                    },
                    { sig: "ALCL", v: { t: "int", n: 4 } },
                  ],
                },
                {
                  g: [
                    { sig: "ALNA", v: { t: "int", n: 4 } },
                    { sig: "ALNT", v: { t: "int", n: 4 } },
                  ],
                },
                {
                  g: [
                    { sig: "ALFE", v: { t: "bytes", n: 4 } },
                    { sig: "ALFD", v: { t: "bytes", n: 0 } },
                  ],
                },
                {
                  r: {
                    g: [
                      {
                        sig: "CTDA",
                        v: {
                          t: "struct",
                          m: [
                            { t: "int", n: 1 },
                            { t: "bytes", n: 3, p: "ignore" },
                            { t: "raw" },
                            { t: "int", n: 2 },
                            { t: "bytes", n: 2, p: "ignore" },
                            { t: "raw" },
                            { t: "raw" },
                            { t: "int", n: 4 },
                            { t: "raw" },
                            { t: "int", n: 4 },
                          ],
                        },
                      },
                      { sig: "CIS1", v: { t: "str" } },
                      { sig: "CIS2", v: { t: "str" } },
                    ],
                  },
                },
                { sig: "KSIZ", v: { t: "int", n: 4, p: "benign" }, p: "benign" },
                { sig: "KWDA", v: { t: "array", e: { t: "fid" }, c: 0, sorted: true } },
                { sig: "COCT", v: { t: "int", n: 4, p: "benign" }, p: "benign" },
                {
                  r: {
                    g: [
                      { sig: "CNTO", v: { t: "struct", m: [{ t: "fid" }, { t: "int", n: 4 }] } },
                      {
                        sig: "COED",
                        v: {
                          t: "struct",
                          m: [{ t: "fid" }, { t: "raw" }, { t: "float", d: 6, scale: 1 }],
                        },
                      },
                    ],
                  },
                  sorted: true,
                },
                { sig: "SPOR", v: { t: "fid" } },
                { sig: "OCOR", v: { t: "fid" } },
                { sig: "GWOR", v: { t: "fid" } },
                { sig: "ECOR", v: { t: "fid" } },
                { sig: "ALDN", v: { t: "fid" } },
                { r: { sig: "ALSP", v: { t: "fid" } } },
                { r: { sig: "ALFC", v: { t: "fid" } } },
                { r: { sig: "ALPC", v: { t: "fid" } } },
                { sig: "VTCK", v: { t: "fid" } },
                { sig: "ALED", v: { t: "empty" } },
              ],
            },
          ],
          union: true,
        },
      },
      { sig: "NNAM", v: { t: "str" } },
      {
        r: {
          g: [
            {
              sig: "QSTA",
              v: { t: "struct", m: [{ t: "fid" }, { t: "int", n: 1 }, { t: "bytes", n: 3 }] },
            },
            {
              r: {
                g: [
                  {
                    sig: "CTDA",
                    v: {
                      t: "struct",
                      m: [
                        { t: "int", n: 1 },
                        { t: "bytes", n: 3, p: "ignore" },
                        { t: "raw" },
                        { t: "int", n: 2 },
                        { t: "bytes", n: 2, p: "ignore" },
                        { t: "raw" },
                        { t: "raw" },
                        { t: "int", n: 4 },
                        { t: "raw" },
                        { t: "int", n: 4 },
                      ],
                    },
                  },
                  { sig: "CIS1", v: { t: "str" } },
                  { sig: "CIS2", v: { t: "str" } },
                ],
              },
            },
          ],
        },
      },
    ],
    RACE: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      { sig: "FULL", v: { t: "lstr" } },
      { sig: "DESC", v: { t: "lstr" } },
      { sig: "SPCT", v: { t: "int", n: 4, p: "benign" }, p: "benign" },
      { r: { sig: "SPLO", v: { t: "fid" } }, sorted: true },
      { sig: "WNAM", v: { t: "fid" } },
      {
        g: [
          {
            sig: "BOD2",
            v: {
              t: "struct",
              m: [{ t: "int", n: 4 }, { t: "raw" }, { t: "raw" }, { t: "int", n: 4 }],
            },
          },
          {
            sig: "BODT",
            v: {
              t: "struct",
              m: [
                { t: "int", n: 4 },
                { t: "int", n: 1 },
                { t: "bytes", n: 3, p: "ignore" },
                { t: "int", n: 4 },
              ],
            },
          },
        ],
        union: true,
      },
      { sig: "KSIZ", v: { t: "int", n: 4, p: "benign" }, p: "benign" },
      { sig: "KWDA", v: { t: "array", e: { t: "fid" }, c: 0, sorted: true } },
      {
        sig: "DATA",
        v: {
          t: "struct",
          m: [
            {
              t: "array",
              e: {
                t: "struct",
                m: [
                  { t: "int", n: 1 },
                  { t: "int", n: 1 },
                ],
              },
              c: 7,
              sorted: true,
            },
            { t: "bytes", n: 2 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "int", n: 4 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            { t: "float", d: 6, scale: 1 },
            { t: "int", n: 4 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "int", n: 4 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "int", n: 4 },
            {
              t: "struct",
              m: [
                { t: "float", d: 6, scale: 1 },
                { t: "float", d: 6, scale: 1 },
                { t: "float", d: 6, scale: 1 },
                { t: "float", d: 6, scale: 1 },
                { t: "float", d: 6, scale: 1 },
                { t: "float", d: 6, scale: 1 },
                { t: "float", d: 6, scale: 1 },
                { t: "float", d: 6, scale: 1 },
                { t: "float", d: 6, scale: 1 },
              ],
            },
          ],
        },
      },
      { sig: "MNAM", v: { t: "empty" } },
      { sig: "ANAM", v: { t: "str" } },
      { sig: "MODT", v: { t: "raw" } },
      { sig: "FNAM", v: { t: "empty" } },
      { sig: "ANAM", v: { t: "str" } },
      { sig: "MODT", v: { t: "raw" } },
      { sig: "NAM2", v: { t: "empty" } },
      { r: { sig: "MTNM", v: { t: "bytes", n: 4 } }, sorted: true },
      { sig: "VTCK", v: { t: "array", e: { t: "fid" }, c: 2, sorted: false } },
      { sig: "DNAM", v: { t: "array", e: { t: "fid" }, c: 2, sorted: false } },
      { sig: "HCLF", v: { t: "array", e: { t: "fid" }, c: 2, sorted: false } },
      { sig: "TINL", v: { t: "int", n: 2 } },
      { sig: "PNAM", v: { t: "float", d: 6, scale: 1 } },
      { sig: "UNAM", v: { t: "float", d: 6, scale: 1 } },
      { sig: "ATKR", v: { t: "fid" } },
      {
        r: {
          g: [
            {
              sig: "ATKD",
              v: {
                t: "struct",
                m: [
                  { t: "float", d: 6, scale: 1 },
                  { t: "float", d: 6, scale: 1 },
                  { t: "fid" },
                  { t: "int", n: 4 },
                  { t: "float", d: 6, scale: 1 },
                  { t: "float", d: 6, scale: 1 },
                  { t: "float", d: 6, scale: 1 },
                  { t: "fid" },
                  { t: "float", d: 6, scale: 1 },
                  { t: "float", d: 6, scale: 1 },
                  { t: "float", d: 6, scale: 1 },
                ],
              },
            },
            { sig: "ATKE", v: { t: "str" } },
          ],
        },
        sorted: true,
      },
      {
        g: [
          { sig: "NAM1", v: { t: "empty" } },
          {
            g: [
              { sig: "MNAM", v: { t: "empty" } },
              {
                r: {
                  g: [
                    { sig: "INDX", v: { t: "int", n: 4 } },
                    {
                      g: [
                        { sig: "MODL", v: { t: "str" } },
                        { sig: "MODT", v: { t: "raw" } },
                        {
                          sig: "MODS",
                          v: {
                            t: "array",
                            e: {
                              t: "struct",
                              m: [{ t: "bytes", n: 0 }, { t: "fid" }, { t: "int", n: 4 }],
                            },
                            c: -1,
                            sorted: true,
                          },
                        },
                      ],
                    },
                  ],
                },
                sorted: true,
              },
            ],
          },
          {
            g: [
              { sig: "FNAM", v: { t: "empty" } },
              {
                r: {
                  g: [
                    { sig: "INDX", v: { t: "int", n: 4 } },
                    {
                      g: [
                        { sig: "MODL", v: { t: "str" } },
                        { sig: "MODT", v: { t: "raw" } },
                        {
                          sig: "MODS",
                          v: {
                            t: "array",
                            e: {
                              t: "struct",
                              m: [{ t: "bytes", n: 0 }, { t: "fid" }, { t: "int", n: 4 }],
                            },
                            c: -1,
                            sorted: true,
                          },
                        },
                      ],
                    },
                  ],
                },
                sorted: true,
              },
            ],
          },
        ],
      },
      { sig: "HNAM", v: { t: "array", e: { t: "fid" }, c: 0, sorted: true } },
      { sig: "ENAM", v: { t: "array", e: { t: "fid" }, c: 0, sorted: true } },
      { sig: "GNAM", v: { t: "fid" } },
      { sig: "NAM2", v: { t: "empty" } },
      { sig: "NAM3", v: { t: "empty" } },
      {
        g: [
          { sig: "MNAM", v: { t: "empty" } },
          {
            g: [
              { sig: "MODL", v: { t: "str" } },
              { sig: "MODT", v: { t: "raw" } },
              {
                sig: "MODS",
                v: {
                  t: "array",
                  e: { t: "struct", m: [{ t: "bytes", n: 0 }, { t: "fid" }, { t: "int", n: 4 }] },
                  c: -1,
                  sorted: true,
                },
              },
            ],
          },
        ],
      },
      {
        g: [
          { sig: "FNAM", v: { t: "empty" } },
          {
            g: [
              { sig: "MODL", v: { t: "str" } },
              { sig: "MODT", v: { t: "raw" } },
              {
                sig: "MODS",
                v: {
                  t: "array",
                  e: { t: "struct", m: [{ t: "bytes", n: 0 }, { t: "fid" }, { t: "int", n: 4 }] },
                  c: -1,
                  sorted: true,
                },
              },
            ],
          },
        ],
      },
      { sig: "NAM4", v: { t: "fid" } },
      { sig: "NAM5", v: { t: "fid" } },
      { sig: "NAM7", v: { t: "fid" } },
      { sig: "ONAM", v: { t: "fid" } },
      { sig: "LNAM", v: { t: "fid" } },
      { r: { sig: "NAME", v: { t: "str" } } },
      {
        r: {
          g: [
            { sig: "MTYP", v: { t: "fid" } },
            {
              sig: "SPED",
              v: {
                t: "struct",
                m: [
                  { t: "float", d: 6, scale: 1 },
                  { t: "float", d: 6, scale: 1 },
                  { t: "float", d: 6, scale: 1 },
                  { t: "float", d: 6, scale: 1 },
                  { t: "float", d: 6, scale: 1 },
                  { t: "float", d: 6, scale: 1 },
                  { t: "float", d: 6, scale: 1 },
                  { t: "float", d: 6, scale: 1 },
                  { t: "float", d: 6, scale: 1 },
                  { t: "float", d: 6, scale: 1 },
                  { t: "float", d: 6, scale: 1 },
                ],
              },
            },
          ],
        },
        sorted: true,
      },
      { sig: "VNAM", v: { t: "int", n: 4 } },
      { r: { sig: "QNAM", v: { t: "fid" } }, sorted: true },
      { sig: "UNES", v: { t: "fid" } },
      { r: { sig: "PHTN", v: { t: "str" } } },
      {
        g: [
          {
            g: [
              {
                sig: "PHWT",
                v: {
                  t: "struct",
                  m: [
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                  ],
                },
              },
            ],
          },
          {
            g: [
              {
                sig: "PHWT",
                v: {
                  t: "struct",
                  m: [
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                  ],
                },
              },
            ],
          },
          {
            g: [
              {
                sig: "PHWT",
                v: {
                  t: "struct",
                  m: [
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                  ],
                },
              },
            ],
          },
          {
            g: [
              {
                sig: "PHWT",
                v: {
                  t: "struct",
                  m: [
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                  ],
                },
              },
            ],
          },
          {
            g: [
              {
                sig: "PHWT",
                v: {
                  t: "struct",
                  m: [
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                  ],
                },
              },
            ],
          },
          {
            g: [
              {
                sig: "PHWT",
                v: {
                  t: "struct",
                  m: [
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                  ],
                },
              },
            ],
          },
          {
            g: [
              {
                sig: "PHWT",
                v: {
                  t: "struct",
                  m: [
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                  ],
                },
              },
            ],
          },
          {
            g: [
              {
                sig: "PHWT",
                v: {
                  t: "struct",
                  m: [
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                  ],
                },
              },
            ],
          },
          {
            g: [
              {
                sig: "PHWT",
                v: {
                  t: "struct",
                  m: [
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                  ],
                },
              },
            ],
          },
          {
            g: [
              {
                sig: "PHWT",
                v: {
                  t: "struct",
                  m: [
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                  ],
                },
              },
            ],
          },
          {
            g: [
              {
                sig: "PHWT",
                v: {
                  t: "struct",
                  m: [
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                  ],
                },
              },
            ],
          },
          {
            g: [
              {
                sig: "PHWT",
                v: {
                  t: "struct",
                  m: [
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                  ],
                },
              },
            ],
          },
          {
            g: [
              {
                sig: "PHWT",
                v: {
                  t: "struct",
                  m: [
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                  ],
                },
              },
            ],
          },
          {
            g: [
              {
                sig: "PHWT",
                v: {
                  t: "struct",
                  m: [
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                  ],
                },
              },
            ],
          },
          {
            g: [
              {
                sig: "PHWT",
                v: {
                  t: "struct",
                  m: [
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                  ],
                },
              },
            ],
          },
          {
            g: [
              {
                sig: "PHWT",
                v: {
                  t: "struct",
                  m: [
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                  ],
                },
              },
            ],
          },
          {
            g: [
              {
                sig: "PHWT",
                v: {
                  t: "struct",
                  m: [
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                  ],
                },
              },
            ],
          },
          {
            g: [
              {
                sig: "PHWT",
                v: {
                  t: "struct",
                  m: [
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                  ],
                },
              },
            ],
          },
          {
            g: [
              {
                sig: "PHWT",
                v: {
                  t: "struct",
                  m: [
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                  ],
                },
              },
            ],
          },
          {
            g: [
              {
                sig: "PHWT",
                v: {
                  t: "struct",
                  m: [
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                  ],
                },
              },
            ],
          },
          {
            g: [
              {
                sig: "PHWT",
                v: {
                  t: "struct",
                  m: [
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                  ],
                },
              },
            ],
          },
          {
            g: [
              {
                sig: "PHWT",
                v: {
                  t: "struct",
                  m: [
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                  ],
                },
              },
            ],
          },
          {
            g: [
              {
                sig: "PHWT",
                v: {
                  t: "struct",
                  m: [
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                  ],
                },
              },
            ],
          },
          {
            g: [
              {
                sig: "PHWT",
                v: {
                  t: "struct",
                  m: [
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                  ],
                },
              },
            ],
          },
          {
            g: [
              {
                sig: "PHWT",
                v: {
                  t: "struct",
                  m: [
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                  ],
                },
              },
            ],
          },
          {
            g: [
              {
                sig: "PHWT",
                v: {
                  t: "struct",
                  m: [
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                  ],
                },
              },
            ],
          },
          {
            g: [
              {
                sig: "PHWT",
                v: {
                  t: "struct",
                  m: [
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                  ],
                },
              },
            ],
          },
          {
            g: [
              {
                sig: "PHWT",
                v: {
                  t: "struct",
                  m: [
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                  ],
                },
              },
            ],
          },
          {
            g: [
              {
                sig: "PHWT",
                v: {
                  t: "struct",
                  m: [
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                  ],
                },
              },
            ],
          },
          {
            g: [
              {
                sig: "PHWT",
                v: {
                  t: "struct",
                  m: [
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                  ],
                },
              },
            ],
          },
          {
            g: [
              {
                sig: "PHWT",
                v: {
                  t: "struct",
                  m: [
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                  ],
                },
              },
            ],
          },
          {
            g: [
              {
                sig: "PHWT",
                v: {
                  t: "struct",
                  m: [
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                  ],
                },
              },
            ],
          },
          {
            g: [
              {
                sig: "PHWT",
                v: {
                  t: "struct",
                  m: [
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                  ],
                },
              },
            ],
          },
          {
            g: [
              {
                sig: "PHWT",
                v: {
                  t: "struct",
                  m: [
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                  ],
                },
              },
            ],
          },
          {
            g: [
              {
                sig: "PHWT",
                v: {
                  t: "struct",
                  m: [
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                  ],
                },
              },
            ],
          },
          {
            g: [
              {
                sig: "PHWT",
                v: {
                  t: "struct",
                  m: [
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                  ],
                },
              },
            ],
          },
          {
            g: [
              {
                sig: "PHWT",
                v: {
                  t: "struct",
                  m: [
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                  ],
                },
              },
            ],
          },
          {
            g: [
              {
                sig: "PHWT",
                v: {
                  t: "struct",
                  m: [
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                  ],
                },
              },
            ],
          },
          {
            g: [
              {
                sig: "PHWT",
                v: {
                  t: "struct",
                  m: [
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                  ],
                },
              },
            ],
          },
          {
            g: [
              {
                sig: "PHWT",
                v: {
                  t: "struct",
                  m: [
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                  ],
                },
              },
            ],
          },
          {
            g: [
              {
                sig: "PHWT",
                v: {
                  t: "struct",
                  m: [
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                  ],
                },
              },
            ],
          },
          {
            g: [
              {
                sig: "PHWT",
                v: {
                  t: "struct",
                  m: [
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                  ],
                },
              },
            ],
          },
          {
            g: [
              {
                sig: "PHWT",
                v: {
                  t: "struct",
                  m: [
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                  ],
                },
              },
            ],
          },
        ],
      },
      { sig: "WKMV", v: { t: "fid" } },
      { sig: "RNMV", v: { t: "fid" } },
      { sig: "SWMV", v: { t: "fid" } },
      { sig: "FLMV", v: { t: "fid" } },
      { sig: "SNMV", v: { t: "fid" } },
      { sig: "SPMV", v: { t: "fid" } },
      {
        g: [
          { sig: "NAM0", v: { t: "empty" } },
          {
            g: [
              { sig: "MNAM", v: { t: "empty" } },
              { r: { g: [{ sig: "INDX", v: { t: "int", n: 4 } }] }, sorted: true },
              {
                g: [
                  { sig: "MPAI", v: { t: "bytes", n: 0 } },
                  {
                    sig: "MPAV",
                    v: {
                      t: "struct",
                      m: [
                        { t: "int", n: 4 },
                        { t: "bytes", n: 4 },
                        { t: "bytes", n: 4 },
                        { t: "bytes", n: 4 },
                        { t: "bytes", n: 4 },
                        { t: "bytes", n: 4 },
                        { t: "bytes", n: 4 },
                        { t: "bytes", n: 4 },
                      ],
                    },
                  },
                  { sig: "MPAI", v: { t: "bytes", n: 0 } },
                  {
                    sig: "MPAV",
                    v: {
                      t: "struct",
                      m: [
                        { t: "int", n: 4 },
                        { t: "bytes", n: 4 },
                        { t: "bytes", n: 4 },
                        { t: "bytes", n: 4 },
                        { t: "bytes", n: 4 },
                        { t: "bytes", n: 4 },
                        { t: "bytes", n: 4 },
                        { t: "bytes", n: 4 },
                      ],
                    },
                  },
                  { sig: "MPAI", v: { t: "bytes", n: 0 } },
                  {
                    sig: "MPAV",
                    v: {
                      t: "struct",
                      m: [
                        { t: "int", n: 4 },
                        { t: "int", n: 1 },
                        { t: "bytes", n: 3 },
                        { t: "bytes", n: 4 },
                        { t: "bytes", n: 4 },
                        { t: "bytes", n: 4 },
                        { t: "bytes", n: 4 },
                        { t: "bytes", n: 4 },
                        { t: "bytes", n: 4 },
                      ],
                    },
                  },
                  { sig: "MPAI", v: { t: "bytes", n: 0 } },
                  {
                    sig: "MPAV",
                    v: {
                      t: "struct",
                      m: [
                        { t: "int", n: 4 },
                        { t: "bytes", n: 4 },
                        { t: "bytes", n: 4 },
                        { t: "bytes", n: 4 },
                        { t: "bytes", n: 4 },
                        { t: "bytes", n: 4 },
                        { t: "bytes", n: 4 },
                        { t: "bytes", n: 4 },
                      ],
                    },
                  },
                ],
              },
              { r: { sig: "RPRM", v: { t: "fid" } }, sorted: true },
              { r: { sig: "AHCM", v: { t: "fid" } }, sorted: true },
              { r: { sig: "FTSM", v: { t: "fid" } }, sorted: true },
              { sig: "DFTM", v: { t: "fid" } },
              {
                r: {
                  g: [
                    {
                      r: {
                        g: [
                          { sig: "TINI", v: { t: "int", n: 2 } },
                          { sig: "TINT", v: { t: "str" } },
                          { sig: "TINP", v: { t: "int", n: 2 } },
                          { sig: "TIND", v: { t: "fid" } },
                        ],
                      },
                    },
                    {
                      r: {
                        g: [
                          { sig: "TINC", v: { t: "fid" } },
                          { sig: "TINV", v: { t: "float", d: 6, scale: 1 } },
                          { sig: "TIRS", v: { t: "int", n: 2 } },
                        ],
                      },
                    },
                  ],
                },
              },
              {
                g: [
                  { sig: "MODL", v: { t: "str" } },
                  { sig: "MODT", v: { t: "raw" } },
                  {
                    sig: "MODS",
                    v: {
                      t: "array",
                      e: {
                        t: "struct",
                        m: [{ t: "bytes", n: 0 }, { t: "fid" }, { t: "int", n: 4 }],
                      },
                      c: -1,
                      sorted: true,
                    },
                  },
                ],
              },
            ],
          },
          {
            g: [
              { sig: "NAM0", v: { t: "empty" } },
              { sig: "FNAM", v: { t: "empty" } },
              { r: { g: [{ sig: "INDX", v: { t: "int", n: 4 } }] }, sorted: true },
              {
                g: [
                  { sig: "MPAI", v: { t: "bytes", n: 0 } },
                  {
                    sig: "MPAV",
                    v: {
                      t: "struct",
                      m: [
                        { t: "int", n: 4 },
                        { t: "bytes", n: 4 },
                        { t: "bytes", n: 4 },
                        { t: "bytes", n: 4 },
                        { t: "bytes", n: 4 },
                        { t: "bytes", n: 4 },
                        { t: "bytes", n: 4 },
                        { t: "bytes", n: 4 },
                      ],
                    },
                  },
                  { sig: "MPAI", v: { t: "bytes", n: 0 } },
                  {
                    sig: "MPAV",
                    v: {
                      t: "struct",
                      m: [
                        { t: "int", n: 4 },
                        { t: "bytes", n: 4 },
                        { t: "bytes", n: 4 },
                        { t: "bytes", n: 4 },
                        { t: "bytes", n: 4 },
                        { t: "bytes", n: 4 },
                        { t: "bytes", n: 4 },
                        { t: "bytes", n: 4 },
                      ],
                    },
                  },
                  { sig: "MPAI", v: { t: "bytes", n: 0 } },
                  {
                    sig: "MPAV",
                    v: {
                      t: "struct",
                      m: [
                        { t: "int", n: 4 },
                        { t: "int", n: 1 },
                        { t: "bytes", n: 3 },
                        { t: "bytes", n: 4 },
                        { t: "bytes", n: 4 },
                        { t: "bytes", n: 4 },
                        { t: "bytes", n: 4 },
                        { t: "bytes", n: 4 },
                        { t: "bytes", n: 4 },
                      ],
                    },
                  },
                  { sig: "MPAI", v: { t: "bytes", n: 0 } },
                  {
                    sig: "MPAV",
                    v: {
                      t: "struct",
                      m: [
                        { t: "int", n: 4 },
                        { t: "bytes", n: 4 },
                        { t: "bytes", n: 4 },
                        { t: "bytes", n: 4 },
                        { t: "bytes", n: 4 },
                        { t: "bytes", n: 4 },
                        { t: "bytes", n: 4 },
                        { t: "bytes", n: 4 },
                      ],
                    },
                  },
                ],
              },
              { r: { sig: "RPRF", v: { t: "fid" } }, sorted: true },
              { r: { sig: "AHCF", v: { t: "fid" } }, sorted: true },
              { r: { sig: "FTSF", v: { t: "fid" } }, sorted: true },
              { sig: "DFTF", v: { t: "fid" } },
              {
                r: {
                  g: [
                    {
                      r: {
                        g: [
                          { sig: "TINI", v: { t: "int", n: 2 } },
                          { sig: "TINT", v: { t: "str" } },
                          { sig: "TINP", v: { t: "int", n: 2 } },
                          { sig: "TIND", v: { t: "fid" } },
                        ],
                      },
                    },
                    {
                      r: {
                        g: [
                          { sig: "TINC", v: { t: "fid" } },
                          { sig: "TINV", v: { t: "float", d: 6, scale: 1 } },
                          { sig: "TIRS", v: { t: "int", n: 2 } },
                        ],
                      },
                    },
                  ],
                },
              },
              {
                g: [
                  { sig: "MODL", v: { t: "str" } },
                  { sig: "MODT", v: { t: "raw" } },
                  {
                    sig: "MODS",
                    v: {
                      t: "array",
                      e: {
                        t: "struct",
                        m: [{ t: "bytes", n: 0 }, { t: "fid" }, { t: "int", n: 4 }],
                      },
                      c: -1,
                      sorted: true,
                    },
                  },
                ],
              },
            ],
          },
        ],
      },
      { sig: "NAM8", v: { t: "fid" } },
      { sig: "RNAM", v: { t: "fid" } },
    ],
    REFR: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "VMAD",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2, p: "ignore" },
            { t: "int", n: 2, p: "ignore" },
            {
              t: "array",
              e: {
                t: "struct",
                m: [
                  { t: "bytes", n: 0 },
                  { t: "int", n: 1 },
                  {
                    t: "array",
                    e: {
                      t: "struct",
                      m: [
                        { t: "bytes", n: 0 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "raw" },
                      ],
                    },
                    c: -2,
                    sorted: true,
                  },
                ],
              },
              c: -2,
              sorted: true,
            },
          ],
        },
      },
      { sig: "NAME", v: { t: "fid" } },
      {
        sig: "XMBO",
        v: {
          t: "struct",
          m: [
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
          ],
        },
      },
      {
        sig: "XPRM",
        v: {
          t: "struct",
          m: [
            {
              t: "struct",
              m: [
                { t: "float", d: 4, scale: 2 },
                { t: "float", d: 4, scale: 2 },
                { t: "float", d: 4, scale: 2 },
              ],
            },
            {
              t: "struct",
              m: [
                { t: "float", d: 0, scale: 255 },
                { t: "float", d: 0, scale: 255 },
                { t: "float", d: 0, scale: 255 },
              ],
            },
            { t: "float", d: 6, scale: 1 },
            { t: "int", n: 4 },
          ],
        },
      },
      { sig: "XORD", v: { t: "array", e: { t: "fid" }, c: 4, sorted: false } },
      {
        sig: "XOCP",
        v: {
          t: "struct",
          m: [
            {
              t: "struct",
              m: [
                { t: "float", d: 6, scale: 2 },
                { t: "float", d: 6, scale: 2 },
              ],
            },
            {
              t: "struct",
              m: [
                { t: "float", d: 6, scale: 1 },
                { t: "float", d: 6, scale: 1 },
                { t: "float", d: 6, scale: 1 },
              ],
            },
            {
              t: "struct",
              m: [
                { t: "float", d: 6, scale: 1 },
                { t: "float", d: 6, scale: 1 },
                { t: "float", d: 6, scale: 1 },
                { t: "float", d: 6, scale: 1 },
              ],
            },
          ],
        },
      },
      {
        sig: "XPOD",
        v: { t: "array", e: { t: "struct", m: [{ t: "fid" }, { t: "fid" }] }, c: 0, sorted: false },
      },
      {
        sig: "XPTL",
        v: {
          t: "struct",
          m: [
            {
              t: "struct",
              m: [
                { t: "float", d: 6, scale: 2 },
                { t: "float", d: 6, scale: 2 },
              ],
            },
            {
              t: "struct",
              m: [
                { t: "float", d: 6, scale: 1 },
                { t: "float", d: 6, scale: 1 },
                { t: "float", d: 6, scale: 1 },
              ],
            },
            {
              t: "struct",
              m: [
                { t: "float", d: 6, scale: 1 },
                { t: "float", d: 6, scale: 1 },
                { t: "float", d: 6, scale: 1 },
                { t: "float", d: 6, scale: 1 },
              ],
            },
          ],
          p: "ignore",
        },
        p: "ignore",
      },
      {
        g: [
          {
            sig: "XRMR",
            v: {
              t: "struct",
              m: [
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "bytes", n: 2 },
              ],
            },
          },
          { sig: "LNAM", v: { t: "fid" } },
          { sig: "INAM", v: { t: "fid" } },
          { r: { sig: "XLRM", v: { t: "fid" } }, sorted: true },
        ],
      },
      { sig: "XMBP", v: { t: "empty", p: "ignore" }, p: "ignore" },
      { sig: "XRGD", v: { t: "bytes", n: 0 } },
      { sig: "XRGB", v: { t: "bytes", n: 0 } },
      { sig: "XRDS", v: { t: "float", d: 6, scale: 1 } },
      {
        r: { sig: "XPWR", v: { t: "struct", m: [{ t: "fid" }, { t: "int", n: 4 }] } },
        sorted: true,
      },
      { r: { sig: "XLTW", v: { t: "fid" } }, sorted: true },
      { sig: "XEMI", v: { t: "fid" } },
      {
        sig: "XLIG",
        v: {
          t: "struct",
          m: [
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "bytes", n: 4 },
          ],
        },
      },
      {
        sig: "XALP",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 1 },
            { t: "int", n: 1 },
          ],
        },
      },
      {
        sig: "XTEL",
        v: {
          t: "struct",
          m: [
            { t: "fid" },
            {
              t: "struct",
              m: [
                {
                  t: "struct",
                  m: [
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                  ],
                },
                {
                  t: "struct",
                  m: [
                    { t: "float", d: 4, scale: 57.29577951308232, angle: true },
                    { t: "float", d: 4, scale: 57.29577951308232, angle: true },
                    { t: "float", d: 4, scale: 57.29577951308232, angle: true },
                  ],
                },
              ],
            },
            { t: "int", n: 4 },
          ],
        },
      },
      { sig: "XTNM", v: { t: "fid" } },
      { sig: "XMBR", v: { t: "fid" } },
      { sig: "XWCN", v: { t: "int", n: 4, p: "benign" }, p: "benign" },
      { sig: "XWCS", v: { t: "int", n: 4, p: "benign" }, p: "benign" },
      {
        sig: "XWCU",
        v: {
          t: "struct",
          m: [
            {
              t: "struct",
              m: [
                { t: "float", d: 6, scale: 1 },
                { t: "float", d: 6, scale: 1 },
                { t: "float", d: 6, scale: 1 },
              ],
            },
            { t: "bytes", n: 4 },
            {
              t: "struct",
              m: [
                { t: "float", d: 6, scale: 1 },
                { t: "float", d: 6, scale: 1 },
                { t: "float", d: 6, scale: 1 },
              ],
            },
            { t: "bytes", n: 4 },
            {
              t: "struct",
              m: [
                { t: "float", d: 6, scale: 1 },
                { t: "float", d: 6, scale: 1 },
                { t: "float", d: 6, scale: 1 },
              ],
            },
            { t: "bytes", n: 4 },
          ],
        },
      },
      {
        sig: "XCVL",
        v: {
          t: "struct",
          m: [
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
          ],
        },
      },
      {
        sig: "XCVR",
        v: {
          t: "struct",
          m: [
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
          ],
        },
      },
      { sig: "XCZC", v: { t: "fid" } },
      { sig: "XCZR", v: { t: "fid" } },
      { sig: "XCZA", v: { t: "bytes", n: 4 } },
      { sig: "XSCL", v: { t: "float", d: 6, scale: 1 } },
      { sig: "XSPC", v: { t: "fid" } },
      {
        g: [
          { sig: "XAPD", v: { t: "int", n: 1 } },
          {
            r: {
              sig: "XAPR",
              v: { t: "struct", m: [{ t: "fid" }, { t: "float", d: 6, scale: 1 }] },
            },
            sorted: true,
          },
        ],
      },
      { sig: "XLIB", v: { t: "fid" } },
      { sig: "XLCM", v: { t: "int", n: 4 } },
      { sig: "XLCN", v: { t: "fid" } },
      { sig: "XTRI", v: { t: "int", n: 4 } },
      {
        sig: "XLOC",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 1 },
            { t: "bytes", n: 3, p: "ignore" },
            { t: "fid" },
            { t: "int", n: 1 },
            { t: "bytes", n: 3, p: "ignore" },
            { t: "bytes", n: 8, p: "ignore" },
          ],
        },
      },
      { sig: "XEZN", v: { t: "fid" } },
      {
        sig: "XNDP",
        v: {
          t: "struct",
          m: [{ t: "fid" }, { t: "int", n: 2 }, { t: "bytes", n: 2, p: "ignore" }],
        },
      },
      { sig: "XLRT", v: { t: "array", e: { t: "fid" }, c: 0, sorted: false } },
      { sig: "XIS2", v: { t: "empty" } },
      {
        g: [
          { sig: "XOWN", v: { t: "fid" } },
          { sig: "XRNK", v: { t: "int", n: 4 } },
        ],
      },
      { sig: "XCNT", v: { t: "int", n: 4 } },
      { sig: "XCHG", v: { t: "float", d: 6, scale: 1 } },
      { sig: "XLRL", v: { t: "fid", p: "benignIfAdded" }, p: "benignIfAdded" },
      {
        sig: "XESP",
        v: {
          t: "struct",
          m: [{ t: "fid" }, { t: "int", n: 1 }, { t: "bytes", n: 3, p: "ignore" }],
        },
      },
      { r: { sig: "XLKR", v: { t: "struct", m: [{ t: "fid" }, { t: "fid" }] } } },
      {
        r: {
          g: [
            { sig: "XPRD", v: { t: "float", d: 6, scale: 1 } },
            { sig: "XPPA", v: { t: "empty" } },
            { sig: "INAM", v: { t: "fid" } },
            { sig: "SCHR", v: { t: "bytes", n: 0, p: "ignore" }, p: "ignore" },
            { sig: "SCTX", v: { t: "bytes", n: 0, p: "ignore" }, p: "ignore" },
            { r: { sig: "PDTO", v: { t: "struct", m: [{ t: "int", n: 4 }, { t: "raw" }] } } },
          ],
        },
      },
      { sig: "XACT", v: { t: "int", n: 4 } },
      { sig: "XHTW", v: { t: "float", d: 6, scale: 1 } },
      { sig: "XFVC", v: { t: "float", d: 6, scale: 1 } },
      { sig: "ONAM", v: { t: "empty" } },
      {
        g: [
          { sig: "XMRK", v: { t: "empty" } },
          { sig: "FNAM", v: { t: "int", n: 1 } },
          { sig: "FULL", v: { t: "lstr" } },
          {
            sig: "TNAM",
            v: {
              t: "struct",
              m: [
                { t: "int", n: 1 },
                { t: "bytes", n: 1 },
              ],
            },
          },
        ],
      },
      { sig: "XATR", v: { t: "fid" } },
      { sig: "XLOD", v: { t: "array", e: { t: "float", d: 6, scale: 1 }, c: 3, sorted: false } },
      {
        sig: "DATA",
        v: {
          t: "struct",
          m: [
            {
              t: "struct",
              m: [
                { t: "float", d: 6, scale: 1 },
                { t: "float", d: 6, scale: 1 },
                { t: "float", d: 6, scale: 1 },
              ],
            },
            {
              t: "struct",
              m: [
                { t: "float", d: 4, scale: 57.29577951308232, angle: true },
                { t: "float", d: 4, scale: 57.29577951308232, angle: true },
                { t: "float", d: 4, scale: 57.29577951308232, angle: true },
              ],
            },
          ],
        },
      },
    ],
    REGN: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "RCLR",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "bytes", n: 1 },
          ],
        },
      },
      { sig: "WNAM", v: { t: "fid" } },
      {
        r: {
          g: [
            { sig: "RPLI", v: { t: "int", n: 4 } },
            {
              sig: "RPLD",
              v: {
                t: "array",
                e: {
                  t: "struct",
                  m: [
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                  ],
                },
                c: 0,
                sorted: false,
              },
            },
          ],
        },
      },
      {
        r: {
          g: [
            {
              sig: "RDAT",
              v: {
                t: "struct",
                m: [
                  { t: "int", n: 4 },
                  { t: "int", n: 1 },
                  { t: "int", n: 1 },
                  { t: "bytes", n: 0 },
                ],
              },
            },
            {
              g: [
                { sig: "ICON", v: { t: "str" } },
                { sig: "MICO", v: { t: "str" } },
              ],
            },
            { sig: "RDMO", v: { t: "fid" } },
            { sig: "RDMP", v: { t: "lstr" } },
            {
              sig: "RDOT",
              v: {
                t: "array",
                e: {
                  t: "struct",
                  m: [
                    { t: "fid" },
                    { t: "int", n: 2 },
                    { t: "bytes", n: 2 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 2 },
                    { t: "int", n: 2 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    { t: "float", d: 6, scale: 1 },
                    {
                      t: "struct",
                      m: [
                        { t: "int", n: 2 },
                        { t: "int", n: 2 },
                        { t: "int", n: 2 },
                      ],
                    },
                    { t: "bytes", n: 2 },
                    { t: "bytes", n: 4 },
                  ],
                },
                c: 0,
                sorted: false,
              },
            },
            {
              sig: "RDGS",
              v: {
                t: "array",
                e: { t: "struct", m: [{ t: "fid" }, { t: "bytes", n: 4 }] },
                c: 0,
                sorted: true,
              },
            },
            {
              sig: "RDWT",
              v: {
                t: "array",
                e: { t: "struct", m: [{ t: "fid" }, { t: "int", n: 4 }, { t: "fid" }] },
                c: 0,
                sorted: true,
              },
            },
          ],
        },
        sorted: true,
      },
    ],
    SOUN: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "OBND",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
          ],
        },
      },
      { sig: "FNAM", v: { t: "bytes", n: 0, p: "ignore" }, p: "ignore" },
      { sig: "SNDD", v: { t: "bytes", n: 0, p: "ignore" }, p: "ignore" },
      { sig: "SDSC", v: { t: "fid" } },
    ],
    SPEL: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "OBND",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
          ],
        },
      },
      { sig: "FULL", v: { t: "lstr" } },
      { sig: "KSIZ", v: { t: "int", n: 4, p: "benign" }, p: "benign" },
      { sig: "KWDA", v: { t: "array", e: { t: "fid" }, c: 0, sorted: true } },
      { sig: "MDOB", v: { t: "fid" } },
      { sig: "ETYP", v: { t: "fid" } },
      { sig: "DESC", v: { t: "lstr" } },
      {
        sig: "SPIT",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            { t: "float", d: 6, scale: 1 },
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "fid" },
          ],
        },
      },
      {
        r: {
          g: [
            { sig: "EFID", v: { t: "fid" } },
            {
              sig: "EFIT",
              v: {
                t: "struct",
                m: [
                  { t: "float", d: 6, scale: 1 },
                  { t: "int", n: 4 },
                  { t: "int", n: 4 },
                ],
              },
            },
            {
              r: {
                g: [
                  {
                    sig: "CTDA",
                    v: {
                      t: "struct",
                      m: [
                        { t: "int", n: 1 },
                        { t: "bytes", n: 3, p: "ignore" },
                        { t: "raw" },
                        { t: "int", n: 2 },
                        { t: "bytes", n: 2, p: "ignore" },
                        { t: "raw" },
                        { t: "raw" },
                        { t: "int", n: 4 },
                        { t: "raw" },
                        { t: "int", n: 4 },
                      ],
                    },
                  },
                  { sig: "CIS1", v: { t: "str" } },
                  { sig: "CIS2", v: { t: "str" } },
                ],
              },
            },
          ],
        },
      },
    ],
    SCRL: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "OBND",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
          ],
        },
      },
      { sig: "FULL", v: { t: "lstr" } },
      { sig: "KSIZ", v: { t: "int", n: 4, p: "benign" }, p: "benign" },
      { sig: "KWDA", v: { t: "array", e: { t: "fid" }, c: 0, sorted: true } },
      { sig: "MDOB", v: { t: "fid" } },
      { sig: "ETYP", v: { t: "fid" } },
      { sig: "DESC", v: { t: "lstr" } },
      {
        g: [
          { sig: "MODL", v: { t: "str" } },
          { sig: "MODT", v: { t: "raw" } },
          {
            sig: "MODS",
            v: {
              t: "array",
              e: { t: "struct", m: [{ t: "bytes", n: 0 }, { t: "fid" }, { t: "int", n: 4 }] },
              c: -1,
              sorted: true,
            },
          },
        ],
      },
      {
        g: [
          {
            sig: "DEST",
            v: {
              t: "struct",
              m: [
                { t: "int", n: 4 },
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "bytes", n: 2 },
              ],
            },
          },
          {
            r: {
              g: [
                {
                  sig: "DSTD",
                  v: {
                    t: "struct",
                    m: [
                      { t: "int", n: 1 },
                      { t: "int", n: 1 },
                      { t: "int", n: 1 },
                      { t: "int", n: 1 },
                      { t: "int", n: 4 },
                      { t: "fid" },
                      { t: "fid" },
                      { t: "int", n: 4 },
                    ],
                  },
                },
                {
                  g: [
                    { sig: "DMDL", v: { t: "str" } },
                    { sig: "DMDT", v: { t: "raw" } },
                    {
                      sig: "DMDS",
                      v: {
                        t: "array",
                        e: {
                          t: "struct",
                          m: [{ t: "bytes", n: 0 }, { t: "fid" }, { t: "int", n: 4 }],
                        },
                        c: -1,
                        sorted: true,
                      },
                    },
                  ],
                },
                { sig: "DSTF", v: { t: "empty" } },
              ],
            },
          },
        ],
      },
      { sig: "YNAM", v: { t: "fid" } },
      { sig: "ZNAM", v: { t: "fid" } },
      {
        sig: "DATA",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 4 },
            { t: "float", d: 6, scale: 1 },
          ],
        },
      },
      {
        sig: "SPIT",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            { t: "float", d: 6, scale: 1 },
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "fid" },
          ],
        },
      },
      {
        r: {
          g: [
            { sig: "EFID", v: { t: "fid" } },
            {
              sig: "EFIT",
              v: {
                t: "struct",
                m: [
                  { t: "float", d: 6, scale: 1 },
                  { t: "int", n: 4 },
                  { t: "int", n: 4 },
                ],
              },
            },
            {
              r: {
                g: [
                  {
                    sig: "CTDA",
                    v: {
                      t: "struct",
                      m: [
                        { t: "int", n: 1 },
                        { t: "bytes", n: 3, p: "ignore" },
                        { t: "raw" },
                        { t: "int", n: 2 },
                        { t: "bytes", n: 2, p: "ignore" },
                        { t: "raw" },
                        { t: "raw" },
                        { t: "int", n: 4 },
                        { t: "raw" },
                        { t: "int", n: 4 },
                      ],
                    },
                  },
                  { sig: "CIS1", v: { t: "str" } },
                  { sig: "CIS2", v: { t: "str" } },
                ],
              },
            },
          ],
        },
      },
    ],
    STAT: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "OBND",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
          ],
        },
      },
      {
        g: [
          { sig: "MODL", v: { t: "str" } },
          { sig: "MODT", v: { t: "raw" } },
          {
            sig: "MODS",
            v: {
              t: "array",
              e: { t: "struct", m: [{ t: "bytes", n: 0 }, { t: "fid" }, { t: "int", n: 4 }] },
              c: -1,
              sorted: true,
            },
          },
        ],
      },
      {
        sig: "DNAM",
        v: {
          t: "struct",
          m: [
            { t: "float", d: 6, scale: 1 },
            { t: "fid" },
            { t: "int", n: 1 },
            { t: "bytes", n: 3, p: "ignore" },
          ],
        },
      },
      {
        sig: "MNAM",
        v: { t: "array", e: { t: "struct", m: [{ t: "str" }] }, c: 4, sorted: false },
      },
      { sig: "ENAM", v: { t: "bytes", n: 0 } },
    ],
    TES4: [
      {
        sig: "HEDR",
        v: {
          t: "struct",
          m: [
            { t: "float", d: 6, scale: 1 },
            { t: "int", n: 4 },
            { t: "int", n: 4 },
          ],
        },
      },
      { sig: "OFST", v: { t: "bytes", n: 0, p: "ignore" }, p: "ignore" },
      { sig: "DELE", v: { t: "bytes", n: 0, p: "ignore" }, p: "ignore" },
      { sig: "CNAM", v: { t: "str" } },
      { sig: "SNAM", v: { t: "str" } },
      {
        r: {
          g: [
            { sig: "MAST", v: { t: "str" } },
            { sig: "DATA", v: { t: "bytes", n: 8, p: "ignore" }, p: "ignore" },
          ],
        },
      },
      { sig: "ONAM", v: { t: "array", e: { t: "fid" }, c: 0, sorted: false } },
      { sig: "SCRN", v: { t: "bytes", n: 0 } },
      { sig: "INTV", v: { t: "bytes", n: 0 } },
      { sig: "INCC", v: { t: "int", n: 4 } },
    ],
    PLYR: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      { sig: "PLYR", v: { t: "fid" } },
    ],
    TREE: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "VMAD",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2, p: "ignore" },
            { t: "int", n: 2, p: "ignore" },
            {
              t: "array",
              e: {
                t: "struct",
                m: [
                  { t: "bytes", n: 0 },
                  { t: "int", n: 1 },
                  {
                    t: "array",
                    e: {
                      t: "struct",
                      m: [
                        { t: "bytes", n: 0 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "raw" },
                      ],
                    },
                    c: -2,
                    sorted: true,
                  },
                ],
              },
              c: -2,
              sorted: true,
            },
          ],
        },
      },
      {
        sig: "OBND",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
          ],
        },
      },
      {
        g: [
          { sig: "MODL", v: { t: "str" } },
          { sig: "MODT", v: { t: "raw" } },
          {
            sig: "MODS",
            v: {
              t: "array",
              e: { t: "struct", m: [{ t: "bytes", n: 0 }, { t: "fid" }, { t: "int", n: 4 }] },
              c: -1,
              sorted: true,
            },
          },
        ],
      },
      { sig: "PFIG", v: { t: "fid" } },
      { sig: "SNAM", v: { t: "fid" } },
      {
        sig: "PFPC",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "int", n: 1 },
          ],
        },
      },
      { sig: "FULL", v: { t: "lstr" } },
      {
        sig: "CNAM",
        v: {
          t: "struct",
          m: [
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
          ],
        },
      },
    ],
    FLOR: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "VMAD",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2, p: "ignore" },
            { t: "int", n: 2, p: "ignore" },
            {
              t: "array",
              e: {
                t: "struct",
                m: [
                  { t: "bytes", n: 0 },
                  { t: "int", n: 1 },
                  {
                    t: "array",
                    e: {
                      t: "struct",
                      m: [
                        { t: "bytes", n: 0 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "raw" },
                      ],
                    },
                    c: -2,
                    sorted: true,
                  },
                ],
              },
              c: -2,
              sorted: true,
            },
          ],
        },
      },
      {
        sig: "OBND",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
          ],
        },
      },
      { sig: "FULL", v: { t: "lstr" } },
      {
        g: [
          { sig: "MODL", v: { t: "str" } },
          { sig: "MODT", v: { t: "raw" } },
          {
            sig: "MODS",
            v: {
              t: "array",
              e: { t: "struct", m: [{ t: "bytes", n: 0 }, { t: "fid" }, { t: "int", n: 4 }] },
              c: -1,
              sorted: true,
            },
          },
        ],
      },
      {
        g: [
          {
            sig: "DEST",
            v: {
              t: "struct",
              m: [
                { t: "int", n: 4 },
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "bytes", n: 2 },
              ],
            },
          },
          {
            r: {
              g: [
                {
                  sig: "DSTD",
                  v: {
                    t: "struct",
                    m: [
                      { t: "int", n: 1 },
                      { t: "int", n: 1 },
                      { t: "int", n: 1 },
                      { t: "int", n: 1 },
                      { t: "int", n: 4 },
                      { t: "fid" },
                      { t: "fid" },
                      { t: "int", n: 4 },
                    ],
                  },
                },
                {
                  g: [
                    { sig: "DMDL", v: { t: "str" } },
                    { sig: "DMDT", v: { t: "raw" } },
                    {
                      sig: "DMDS",
                      v: {
                        t: "array",
                        e: {
                          t: "struct",
                          m: [{ t: "bytes", n: 0 }, { t: "fid" }, { t: "int", n: 4 }],
                        },
                        c: -1,
                        sorted: true,
                      },
                    },
                  ],
                },
                { sig: "DSTF", v: { t: "empty" } },
              ],
            },
          },
        ],
      },
      { sig: "KSIZ", v: { t: "int", n: 4, p: "benign" }, p: "benign" },
      { sig: "KWDA", v: { t: "array", e: { t: "fid" }, c: 0, sorted: true } },
      { sig: "PNAM", v: { t: "bytes", n: 0 } },
      { sig: "RNAM", v: { t: "lstr" } },
      { sig: "FNAM", v: { t: "bytes", n: 0 } },
      { sig: "PFIG", v: { t: "fid" } },
      { sig: "SNAM", v: { t: "fid" } },
      {
        sig: "PFPC",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "int", n: 1 },
          ],
        },
      },
    ],
    WATR: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      { sig: "FULL", v: { t: "lstr" } },
      { r: { sig: "NNAM", v: { t: "str", p: "ignore" }, p: "ignore" } },
      { sig: "ANAM", v: { t: "int", n: 1 } },
      { sig: "FNAM", v: { t: "int", n: 1 } },
      { sig: "MNAM", v: { t: "bytes", n: 0, p: "ignore" }, p: "ignore" },
      { sig: "TNAM", v: { t: "fid" } },
      { sig: "SNAM", v: { t: "fid" } },
      { sig: "XNAM", v: { t: "fid" } },
      { sig: "INAM", v: { t: "fid" } },
      { sig: "DATA", v: { t: "int", n: 2, p: "ignore" }, p: "ignore" },
      {
        sig: "DNAM",
        v: {
          t: "struct",
          m: [
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "bytes", n: 4 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            {
              t: "struct",
              m: [
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "bytes", n: 1 },
              ],
            },
            {
              t: "struct",
              m: [
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "bytes", n: 1 },
              ],
            },
            {
              t: "struct",
              m: [
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "bytes", n: 1 },
              ],
            },
            { t: "bytes", n: 4 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
          ],
        },
      },
      { sig: "GNAM", v: { t: "bytes", n: 0 } },
      {
        sig: "NAM0",
        v: {
          t: "struct",
          m: [
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
          ],
        },
      },
      {
        sig: "NAM1",
        v: {
          t: "struct",
          m: [
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
          ],
        },
      },
      { sig: "NAM2", v: { t: "str" } },
      { sig: "NAM3", v: { t: "str" } },
      { sig: "NAM4", v: { t: "str" } },
      { sig: "NAM5", v: { t: "str" } },
    ],
    WEAP: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "VMAD",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2, p: "ignore" },
            { t: "int", n: 2, p: "ignore" },
            {
              t: "array",
              e: {
                t: "struct",
                m: [
                  { t: "bytes", n: 0 },
                  { t: "int", n: 1 },
                  {
                    t: "array",
                    e: {
                      t: "struct",
                      m: [
                        { t: "bytes", n: 0 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "raw" },
                      ],
                    },
                    c: -2,
                    sorted: true,
                  },
                ],
              },
              c: -2,
              sorted: true,
            },
          ],
        },
      },
      {
        sig: "OBND",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
          ],
        },
      },
      { sig: "FULL", v: { t: "lstr" } },
      {
        g: [
          { sig: "MODL", v: { t: "str" } },
          { sig: "MODT", v: { t: "raw" } },
          {
            sig: "MODS",
            v: {
              t: "array",
              e: { t: "struct", m: [{ t: "bytes", n: 0 }, { t: "fid" }, { t: "int", n: 4 }] },
              c: -1,
              sorted: true,
            },
          },
        ],
      },
      {
        g: [
          { sig: "ICON", v: { t: "str" } },
          { sig: "MICO", v: { t: "str" } },
        ],
      },
      { sig: "EITM", v: { t: "fid" } },
      { sig: "EAMT", v: { t: "int", n: 2 } },
      {
        g: [
          {
            sig: "DEST",
            v: {
              t: "struct",
              m: [
                { t: "int", n: 4 },
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "bytes", n: 2 },
              ],
            },
          },
          {
            r: {
              g: [
                {
                  sig: "DSTD",
                  v: {
                    t: "struct",
                    m: [
                      { t: "int", n: 1 },
                      { t: "int", n: 1 },
                      { t: "int", n: 1 },
                      { t: "int", n: 1 },
                      { t: "int", n: 4 },
                      { t: "fid" },
                      { t: "fid" },
                      { t: "int", n: 4 },
                    ],
                  },
                },
                {
                  g: [
                    { sig: "DMDL", v: { t: "str" } },
                    { sig: "DMDT", v: { t: "raw" } },
                    {
                      sig: "DMDS",
                      v: {
                        t: "array",
                        e: {
                          t: "struct",
                          m: [{ t: "bytes", n: 0 }, { t: "fid" }, { t: "int", n: 4 }],
                        },
                        c: -1,
                        sorted: true,
                      },
                    },
                  ],
                },
                { sig: "DSTF", v: { t: "empty" } },
              ],
            },
          },
        ],
      },
      { sig: "ETYP", v: { t: "fid" } },
      { sig: "BIDS", v: { t: "fid" } },
      { sig: "BAMT", v: { t: "fid" } },
      { sig: "YNAM", v: { t: "fid" } },
      { sig: "ZNAM", v: { t: "fid" } },
      { sig: "KSIZ", v: { t: "int", n: 4, p: "benign" }, p: "benign" },
      { sig: "KWDA", v: { t: "array", e: { t: "fid" }, c: 0, sorted: true } },
      { sig: "DESC", v: { t: "lstr" } },
      { sig: "NNAM", v: { t: "bytes", n: 0, p: "ignore" }, p: "ignore" },
      { sig: "INAM", v: { t: "fid" } },
      { sig: "WNAM", v: { t: "fid" } },
      { sig: "SNAM", v: { t: "fid" } },
      { sig: "XNAM", v: { t: "fid" } },
      { sig: "NAM7", v: { t: "fid" } },
      { sig: "TNAM", v: { t: "fid" } },
      { sig: "UNAM", v: { t: "fid" } },
      { sig: "NAM9", v: { t: "fid" } },
      { sig: "NAM8", v: { t: "fid" } },
      {
        sig: "DATA",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 4 },
            { t: "float", d: 6, scale: 1 },
            { t: "int", n: 2 },
          ],
        },
      },
      {
        sig: "DNAM",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 1 },
            { t: "bytes", n: 3, p: "ignore" },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "int", n: 2 },
            { t: "bytes", n: 2, p: "ignore" },
            { t: "float", d: 6, scale: 1 },
            { t: "bytes", n: 4 },
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "int", n: 4 },
            { t: "int", n: 4 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "bytes", n: 12 },
            { t: "int", n: 4 },
            { t: "bytes", n: 8 },
            { t: "int", n: 4 },
            { t: "bytes", n: 4 },
            { t: "float", d: 6, scale: 1 },
          ],
        },
      },
      {
        sig: "CRDT",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2 },
            { t: "bytes", n: 2, p: "ignore" },
            { t: "float", d: 6, scale: 1 },
            { t: "int", n: 1 },
            { t: "bytes", n: 7, p: "ignore" },
            { t: "fid" },
            { t: "bytes", n: 4, p: "ignore" },
          ],
        },
      },
      { sig: "VNAM", v: { t: "int", n: 4 } },
      { sig: "CNAM", v: { t: "fid" } },
    ],
    WRLD: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        r: {
          sig: "RNAM",
          v: {
            t: "struct",
            m: [
              { t: "int", n: 2, p: "ignore" },
              { t: "int", n: 2, p: "ignore" },
              {
                t: "array",
                e: {
                  t: "struct",
                  m: [
                    { t: "fid", p: "ignore" },
                    { t: "int", n: 2, p: "ignore" },
                    { t: "int", n: 2, p: "ignore" },
                  ],
                },
                c: -1,
                sorted: false,
              },
            ],
          },
        },
      },
      { sig: "FULL", v: { t: "lstr" } },
      {
        sig: "WCTR",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2 },
            { t: "int", n: 2 },
          ],
        },
      },
      { sig: "LTMP", v: { t: "fid" } },
      { sig: "XEZN", v: { t: "fid" } },
      { sig: "XLCN", v: { t: "fid" } },
      {
        g: [
          { sig: "WNAM", v: { t: "fid" } },
          {
            sig: "PNAM",
            v: {
              t: "struct",
              m: [
                { t: "int", n: 1 },
                { t: "bytes", n: 1 },
              ],
            },
          },
        ],
      },
      { sig: "CNAM", v: { t: "fid" } },
      { sig: "NAM2", v: { t: "fid" } },
      { sig: "NAM3", v: { t: "fid" } },
      { sig: "NAM4", v: { t: "float", d: 6, scale: 1 } },
      {
        sig: "DNAM",
        v: {
          t: "struct",
          m: [
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
          ],
        },
      },
      { sig: "ICON", v: { t: "str" } },
      {
        g: [
          {
            g: [
              { sig: "MODL", v: { t: "str" } },
              { sig: "MODT", v: { t: "raw" } },
              {
                sig: "MODS",
                v: {
                  t: "array",
                  e: { t: "struct", m: [{ t: "bytes", n: 0 }, { t: "fid" }, { t: "int", n: 4 }] },
                  c: -1,
                  sorted: true,
                },
              },
            ],
          },
        ],
      },
      {
        sig: "MNAM",
        v: {
          t: "struct",
          m: [
            {
              t: "struct",
              m: [
                { t: "int", n: 4 },
                { t: "int", n: 4 },
              ],
            },
            {
              t: "struct",
              m: [
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 2 },
                    { t: "int", n: 2 },
                  ],
                },
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 2 },
                    { t: "int", n: 2 },
                  ],
                },
              ],
            },
            {
              t: "struct",
              m: [
                { t: "float", d: 6, scale: 1 },
                { t: "float", d: 6, scale: 1 },
                { t: "float", d: 6, scale: 1 },
              ],
            },
          ],
        },
      },
      {
        sig: "ONAM",
        v: {
          t: "struct",
          m: [
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
          ],
        },
      },
      { sig: "NAMA", v: { t: "float", d: 6, scale: 1 } },
      { sig: "DATA", v: { t: "int", n: 1 } },
      {
        g: [
          {
            sig: "NAM0",
            v: {
              t: "struct",
              m: [
                { t: "float", d: 6, scale: 1 },
                { t: "float", d: 6, scale: 1 },
              ],
              p: "ignore",
            },
            p: "ignore",
          },
          {
            sig: "NAM9",
            v: {
              t: "struct",
              m: [
                { t: "float", d: 6, scale: 1 },
                { t: "float", d: 6, scale: 1 },
              ],
              p: "ignore",
            },
            p: "ignore",
          },
        ],
      },
      { sig: "ZNAM", v: { t: "fid" } },
      { sig: "NNAM", v: { t: "str", p: "ignore" }, p: "ignore" },
      { sig: "XNAM", v: { t: "str" } },
      { sig: "TNAM", v: { t: "str" } },
      { sig: "UNAM", v: { t: "str" } },
      { sig: "XWEM", v: { t: "str", p: "ignore" }, p: "ignore" },
      {
        sig: "OFST",
        v: {
          t: "array",
          e: { t: "array", e: { t: "int", n: 4, p: "ignore" }, c: 0, sorted: false, p: "ignore" },
          c: 0,
          sorted: false,
          p: "ignore",
        },
        p: "ignore",
      },
    ],
    WTHR: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      { sig: "A0TX", v: { t: "str" } },
      { sig: "B0TX", v: { t: "str" } },
      { sig: "C0TX", v: { t: "str" } },
      { sig: "D0TX", v: { t: "str" } },
      { sig: "E0TX", v: { t: "str" } },
      { sig: "F0TX", v: { t: "str" } },
      { sig: "G0TX", v: { t: "str" } },
      { sig: "H0TX", v: { t: "str" } },
      { sig: "I0TX", v: { t: "str" } },
      { sig: "J0TX", v: { t: "str" } },
      { sig: "K0TX", v: { t: "str" } },
      { sig: "L0TX", v: { t: "str" } },
      { sig: "DNAM", v: { t: "bytes", n: 0, p: "ignore" }, p: "ignore" },
      { sig: "CNAM", v: { t: "bytes", n: 0, p: "ignore" }, p: "ignore" },
      { sig: "ANAM", v: { t: "bytes", n: 0, p: "ignore" }, p: "ignore" },
      { sig: "BNAM", v: { t: "bytes", n: 0, p: "ignore" }, p: "ignore" },
      { sig: "LNAM", v: { t: "bytes", n: 0 } },
      { sig: "MNAM", v: { t: "fid" } },
      { sig: "NNAM", v: { t: "fid" } },
      { sig: "ONAM", v: { t: "bytes", n: 0, p: "ignore" }, p: "ignore" },
      {
        g: [
          { sig: "RNAM", v: { t: "array", e: { t: "int", n: 1 }, c: 0, sorted: false } },
          { sig: "QNAM", v: { t: "array", e: { t: "int", n: 1 }, c: 0, sorted: false } },
        ],
      },
      {
        sig: "PNAM",
        v: {
          t: "array",
          e: {
            t: "struct",
            m: [
              {
                t: "struct",
                m: [
                  { t: "int", n: 1 },
                  { t: "int", n: 1 },
                  { t: "int", n: 1 },
                  { t: "bytes", n: 1 },
                ],
              },
              {
                t: "struct",
                m: [
                  { t: "int", n: 1 },
                  { t: "int", n: 1 },
                  { t: "int", n: 1 },
                  { t: "bytes", n: 1 },
                ],
              },
              {
                t: "struct",
                m: [
                  { t: "int", n: 1 },
                  { t: "int", n: 1 },
                  { t: "int", n: 1 },
                  { t: "bytes", n: 1 },
                ],
              },
              {
                t: "struct",
                m: [
                  { t: "int", n: 1 },
                  { t: "int", n: 1 },
                  { t: "int", n: 1 },
                  { t: "bytes", n: 1 },
                ],
              },
            ],
          },
          c: 0,
          sorted: false,
        },
      },
      {
        sig: "JNAM",
        v: {
          t: "array",
          e: {
            t: "struct",
            m: [
              { t: "float", d: 6, scale: 1 },
              { t: "float", d: 6, scale: 1 },
              { t: "float", d: 6, scale: 1 },
              { t: "float", d: 6, scale: 1 },
            ],
          },
          c: 0,
          sorted: false,
        },
      },
      {
        sig: "NAM0",
        v: {
          t: "struct",
          m: [
            {
              t: "struct",
              m: [
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
              ],
            },
            {
              t: "struct",
              m: [
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
              ],
            },
            {
              t: "struct",
              m: [
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
              ],
            },
            {
              t: "struct",
              m: [
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
              ],
            },
            {
              t: "struct",
              m: [
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
              ],
            },
            {
              t: "struct",
              m: [
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
              ],
            },
            {
              t: "struct",
              m: [
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
              ],
            },
            {
              t: "struct",
              m: [
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
              ],
            },
            {
              t: "struct",
              m: [
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
              ],
            },
            {
              t: "struct",
              m: [
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
              ],
            },
            {
              t: "struct",
              m: [
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
              ],
            },
            {
              t: "struct",
              m: [
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
              ],
            },
            {
              t: "struct",
              m: [
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
              ],
            },
            {
              t: "struct",
              m: [
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
              ],
            },
            {
              t: "struct",
              m: [
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
              ],
            },
            {
              t: "struct",
              m: [
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
              ],
            },
            {
              t: "struct",
              m: [
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
              ],
            },
          ],
        },
      },
      {
        sig: "FNAM",
        v: {
          t: "struct",
          m: [
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
            { t: "float", d: 6, scale: 1 },
          ],
        },
      },
      {
        sig: "DATA",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 1 },
            { t: "bytes", n: 2 },
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            {
              t: "struct",
              m: [
                { t: "int", n: 1 },
                { t: "int", n: 1 },
                { t: "int", n: 1 },
              ],
            },
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "int", n: 1 },
            { t: "int", n: 1 },
          ],
        },
      },
      { sig: "NAM1", v: { t: "int", n: 4 } },
      { r: { sig: "SNAM", v: { t: "struct", m: [{ t: "fid" }, { t: "int", n: 4 }] } } },
      { r: { sig: "TNAM", v: { t: "fid" } }, sorted: true },
      {
        sig: "IMSP",
        v: { t: "struct", m: [{ t: "fid" }, { t: "fid" }, { t: "fid" }, { t: "fid" }] },
      },
      {
        sig: "HNAM",
        v: { t: "struct", m: [{ t: "fid" }, { t: "fid" }, { t: "fid" }, { t: "fid" }] },
      },
      {
        g: [
          {
            sig: "DALC",
            v: {
              t: "struct",
              m: [
                {
                  t: "struct",
                  m: [
                    {
                      t: "struct",
                      m: [
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "bytes", n: 1 },
                      ],
                    },
                    {
                      t: "struct",
                      m: [
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "bytes", n: 1 },
                      ],
                    },
                    {
                      t: "struct",
                      m: [
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "bytes", n: 1 },
                      ],
                    },
                    {
                      t: "struct",
                      m: [
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "bytes", n: 1 },
                      ],
                    },
                    {
                      t: "struct",
                      m: [
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "bytes", n: 1 },
                      ],
                    },
                    {
                      t: "struct",
                      m: [
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "bytes", n: 1 },
                      ],
                    },
                  ],
                },
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
                { t: "float", d: 6, scale: 1 },
              ],
            },
          },
          {
            sig: "DALC",
            v: {
              t: "struct",
              m: [
                {
                  t: "struct",
                  m: [
                    {
                      t: "struct",
                      m: [
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "bytes", n: 1 },
                      ],
                    },
                    {
                      t: "struct",
                      m: [
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "bytes", n: 1 },
                      ],
                    },
                    {
                      t: "struct",
                      m: [
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "bytes", n: 1 },
                      ],
                    },
                    {
                      t: "struct",
                      m: [
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "bytes", n: 1 },
                      ],
                    },
                    {
                      t: "struct",
                      m: [
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "bytes", n: 1 },
                      ],
                    },
                    {
                      t: "struct",
                      m: [
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "bytes", n: 1 },
                      ],
                    },
                  ],
                },
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
                { t: "float", d: 6, scale: 1 },
              ],
            },
          },
          {
            sig: "DALC",
            v: {
              t: "struct",
              m: [
                {
                  t: "struct",
                  m: [
                    {
                      t: "struct",
                      m: [
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "bytes", n: 1 },
                      ],
                    },
                    {
                      t: "struct",
                      m: [
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "bytes", n: 1 },
                      ],
                    },
                    {
                      t: "struct",
                      m: [
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "bytes", n: 1 },
                      ],
                    },
                    {
                      t: "struct",
                      m: [
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "bytes", n: 1 },
                      ],
                    },
                    {
                      t: "struct",
                      m: [
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "bytes", n: 1 },
                      ],
                    },
                    {
                      t: "struct",
                      m: [
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "bytes", n: 1 },
                      ],
                    },
                  ],
                },
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
                { t: "float", d: 6, scale: 1 },
              ],
            },
          },
          {
            sig: "DALC",
            v: {
              t: "struct",
              m: [
                {
                  t: "struct",
                  m: [
                    {
                      t: "struct",
                      m: [
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "bytes", n: 1 },
                      ],
                    },
                    {
                      t: "struct",
                      m: [
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "bytes", n: 1 },
                      ],
                    },
                    {
                      t: "struct",
                      m: [
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "bytes", n: 1 },
                      ],
                    },
                    {
                      t: "struct",
                      m: [
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "bytes", n: 1 },
                      ],
                    },
                    {
                      t: "struct",
                      m: [
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "bytes", n: 1 },
                      ],
                    },
                    {
                      t: "struct",
                      m: [
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "int", n: 1 },
                        { t: "bytes", n: 1 },
                      ],
                    },
                  ],
                },
                {
                  t: "struct",
                  m: [
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "int", n: 1 },
                    { t: "bytes", n: 1 },
                  ],
                },
                { t: "float", d: 6, scale: 1 },
              ],
            },
          },
        ],
      },
      { sig: "NAM2", v: { t: "bytes", n: 0, p: "ignore" }, p: "ignore" },
      { sig: "NAM3", v: { t: "bytes", n: 0, p: "ignore" }, p: "ignore" },
      {
        g: [
          {
            g: [
              { sig: "MODL", v: { t: "str" } },
              { sig: "MODT", v: { t: "raw" } },
              {
                sig: "MODS",
                v: {
                  t: "array",
                  e: { t: "struct", m: [{ t: "bytes", n: 0 }, { t: "fid" }, { t: "int", n: 4 }] },
                  c: -1,
                  sorted: true,
                },
              },
            ],
          },
        ],
      },
      { sig: "GNAM", v: { t: "fid" } },
    ],
    VOLI: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      { sig: "CNAM", v: { t: "float", d: 6, scale: 1 } },
      { sig: "DNAM", v: { t: "float", d: 6, scale: 1 } },
      { sig: "HNAM", v: { t: "float", d: 6, scale: 1 } },
      { sig: "INAM", v: { t: "float", d: 6, scale: 1 } },
      { sig: "JNAM", v: { t: "float", d: 6, scale: 1 } },
      { sig: "KNAM", v: { t: "float", d: 6, scale: 1 } },
      { sig: "LNAM", v: { t: "float", d: 6, scale: 1 } },
      { sig: "MNAM", v: { t: "float", d: 6, scale: 1 } },
      { sig: "NNAM", v: { t: "float", d: 6, scale: 1 } },
    ],
    LENS: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      { sig: "CNAM", v: { t: "float", d: 6, scale: 1 } },
      { sig: "DNAM", v: { t: "float", d: 6, scale: 1 } },
      { sig: "LFSP", v: { t: "int", n: 4, p: "benign" }, p: "benign" },
      {
        r: {
          g: [
            { sig: "DNAM", v: { t: "str" } },
            { sig: "FNAM", v: { t: "str" } },
            {
              sig: "LFSD",
              v: {
                t: "struct",
                m: [
                  {
                    t: "struct",
                    m: [
                      { t: "float", d: 0, scale: 255 },
                      { t: "float", d: 0, scale: 255 },
                      { t: "float", d: 0, scale: 255 },
                    ],
                  },
                  { t: "float", d: 6, scale: 1 },
                  { t: "float", d: 6, scale: 1 },
                  { t: "float", d: 6, scale: 1 },
                  { t: "float", d: 6, scale: 1 },
                  { t: "float", d: 6, scale: 1 },
                  { t: "int", n: 4 },
                ],
              },
            },
          ],
        },
      },
    ],
    CLDC: [{ sig: "EDID", v: { t: "raw", p: "override" }, p: "override" }],
    HAIR: [{ sig: "EDID", v: { t: "raw", p: "override" }, p: "override" }],
    PWAT: [{ sig: "EDID", v: { t: "raw", p: "override" }, p: "override" }],
    RGDL: [{ sig: "EDID", v: { t: "raw", p: "override" }, p: "override" }],
    SCOL: [
      { sig: "EDID", v: { t: "raw", p: "override" }, p: "override" },
      {
        sig: "OBND",
        v: {
          t: "struct",
          m: [
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
            { t: "int", n: 2 },
          ],
        },
      },
      {
        g: [
          { sig: "MODL", v: { t: "str" } },
          { sig: "MODT", v: { t: "raw" } },
          {
            sig: "MODS",
            v: {
              t: "array",
              e: { t: "struct", m: [{ t: "bytes", n: 0 }, { t: "fid" }, { t: "int", n: 4 }] },
              c: -1,
              sorted: true,
            },
          },
        ],
      },
      {
        r: {
          g: [
            { sig: "ONAM", v: { t: "fid" } },
            {
              sig: "DATA",
              v: {
                t: "array",
                e: {
                  t: "struct",
                  m: [
                    {
                      t: "struct",
                      m: [
                        { t: "float", d: 6, scale: 1 },
                        { t: "float", d: 6, scale: 1 },
                        { t: "float", d: 6, scale: 1 },
                      ],
                    },
                    {
                      t: "struct",
                      m: [
                        { t: "float", d: 4, scale: 57.29577951308232, angle: true },
                        { t: "float", d: 4, scale: 57.29577951308232, angle: true },
                        { t: "float", d: 4, scale: 57.29577951308232, angle: true },
                      ],
                    },
                    { t: "float", d: 6, scale: 1 },
                  ],
                },
                c: 0,
                sorted: true,
              },
            },
          ],
        },
      },
    ],
    SCPT: [{ sig: "EDID", v: { t: "raw", p: "override" }, p: "override" }],
  },
  ctda: {
    "0": ["ptNone", "ptNone", "ptNone"],
    "1": ["ptObjectReference", "ptNone", "ptNone"],
    "5": ["ptNone", "ptNone", "ptNone"],
    "6": ["ptAxis", "ptNone", "ptNone"],
    "8": ["ptAxis", "ptNone", "ptNone"],
    "10": ["ptAxis", "ptNone", "ptNone"],
    "11": ["ptAxis", "ptNone", "ptNone"],
    "12": ["ptNone", "ptNone", "ptNone"],
    "14": ["ptActorValue", "ptNone", "ptNone"],
    "18": ["ptNone", "ptNone", "ptNone"],
    "24": ["ptNone", "ptNone", "ptNone"],
    "25": ["ptNone", "ptNone", "ptNone"],
    "26": ["ptNone", "ptNone", "ptNone"],
    "27": ["ptObjectReference", "ptNone", "ptNone"],
    "32": ["ptObjectReference", "ptNone", "ptNone"],
    "35": ["ptNone", "ptNone", "ptNone"],
    "36": ["ptInteger", "ptNone", "ptNone"],
    "39": ["ptNone", "ptNone", "ptNone"],
    "41": ["ptNone", "ptNone", "ptNone"],
    "42": ["ptActor", "ptNone", "ptNone"],
    "43": ["ptActor", "ptNone", "ptNone"],
    "44": ["ptActor", "ptNone", "ptNone"],
    "45": ["ptActor", "ptNone", "ptNone"],
    "46": ["ptNone", "ptNone", "ptNone"],
    "47": ["ptInventoryObject", "ptNone", "ptNone"],
    "48": ["ptNone", "ptNone", "ptNone"],
    "49": ["ptNone", "ptNone", "ptNone"],
    "50": ["ptNone", "ptNone", "ptNone"],
    "53": ["ptObjectReference", "ptVariableName", "ptNone"],
    "56": ["ptQuest", "ptNone", "ptNone"],
    "58": ["ptQuest", "ptNone", "ptNone"],
    "59": ["ptQuest", "ptQuestStage", "ptNone"],
    "60": ["ptFaction", "ptActor", "ptNone"],
    "61": ["ptNone", "ptNone", "ptNone"],
    "62": ["ptNone", "ptNone", "ptNone"],
    "63": ["ptNone", "ptNone", "ptNone"],
    "64": ["ptNone", "ptNone", "ptNone"],
    "65": ["ptNone", "ptNone", "ptNone"],
    "66": ["ptActor", "ptNone", "ptNone"],
    "67": ["ptCell", "ptNone", "ptNone"],
    "68": ["ptClass", "ptNone", "ptNone"],
    "69": ["ptRace", "ptNone", "ptNone"],
    "70": ["ptSex", "ptNone", "ptNone"],
    "71": ["ptFaction", "ptNone", "ptNone"],
    "72": ["ptReferencableObject", "ptNone", "ptNone"],
    "73": ["ptFaction", "ptNone", "ptNone"],
    "74": ["ptGlobal", "ptNone", "ptNone"],
    "75": ["ptNone", "ptNone", "ptNone"],
    "77": ["ptNone", "ptNone", "ptNone"],
    "79": ["ptQuest", "ptVariableName", "ptNone"],
    "80": ["ptNone", "ptNone", "ptNone"],
    "81": ["ptNone", "ptNone", "ptNone"],
    "84": ["ptActorBase", "ptNone", "ptNone"],
    "91": ["ptNone", "ptNone", "ptNone"],
    "98": ["ptInteger", "ptInteger", "ptNone"],
    "99": ["ptObjectReference", "ptNone", "ptNone"],
    "101": ["ptNone", "ptNone", "ptNone"],
    "102": ["ptNone", "ptNone", "ptNone"],
    "103": ["ptNone", "ptNone", "ptNone"],
    "106": ["ptNone", "ptNone", "ptNone"],
    "107": ["ptNone", "ptNone", "ptNone"],
    "108": ["ptNone", "ptNone", "ptNone"],
    "109": ["ptActorValue", "ptNone", "ptNone"],
    "110": ["ptNone", "ptNone", "ptNone"],
    "111": ["ptNone", "ptNone", "ptNone"],
    "112": ["ptNone", "ptNone", "ptNone"],
    "116": ["ptNone", "ptNone", "ptNone"],
    "117": ["ptRegion", "ptNone", "ptNone"],
    "118": ["ptNone", "ptNone", "ptNone"],
    "122": ["ptActor", "ptCrimeType", "ptNone"],
    "123": ["ptNone", "ptNone", "ptNone"],
    "125": ["ptNone", "ptNone", "ptNone"],
    "127": ["ptNone", "ptNone", "ptNone"],
    "128": ["ptNone", "ptNone", "ptNone"],
    "129": ["ptClass", "ptNone", "ptNone"],
    "130": ["ptRace", "ptNone", "ptNone"],
    "131": ["ptSex", "ptNone", "ptNone"],
    "132": ["ptFaction", "ptNone", "ptNone"],
    "133": ["ptNone", "ptNone", "ptNone"],
    "134": ["ptNone", "ptNone", "ptNone"],
    "135": ["ptNone", "ptNone", "ptNone"],
    "136": ["ptObjectReference", "ptNone", "ptNone"],
    "141": ["ptNone", "ptNone", "ptNone"],
    "142": ["ptNone", "ptNone", "ptNone"],
    "143": ["ptNone", "ptNone", "ptNone"],
    "144": ["ptNone", "ptNone", "ptNone"],
    "145": ["ptNone", "ptNone", "ptNone"],
    "146": ["ptNone", "ptNone", "ptNone"],
    "147": ["ptNone", "ptNone", "ptNone"],
    "148": ["ptNone", "ptNone", "ptNone"],
    "149": ["ptWeather", "ptNone", "ptNone"],
    "150": ["ptNone", "ptNone", "ptNone"],
    "152": ["ptFaction", "ptNone", "ptNone"],
    "153": ["ptNone", "ptNone", "ptNone"],
    "154": ["ptNone", "ptNone", "ptNone"],
    "157": ["ptNone", "ptNone", "ptNone"],
    "159": ["ptNone", "ptNone", "ptNone"],
    "161": ["ptPackage", "ptNone", "ptNone"],
    "162": ["ptObjectReference", "ptNone", "ptNone"],
    "163": ["ptFurniture", "ptNone", "ptNone"],
    "170": ["ptNone", "ptNone", "ptNone"],
    "172": ["ptActor", "ptNone", "ptNone"],
    "175": ["ptNone", "ptNone", "ptNone"],
    "176": ["ptNone", "ptNone", "ptNone"],
    "180": ["ptObjectReference", "ptKeyword", "ptNone"],
    "181": ["ptAlias", "ptKeyword", "ptNone"],
    "182": ["ptInventoryObject", "ptNone", "ptNone"],
    "185": ["ptNone", "ptNone", "ptNone"],
    "190": ["ptNone", "ptNone", "ptNone"],
    "192": ["ptNone", "ptNone", "ptNone"],
    "193": ["ptFaction", "ptNone", "ptNone"],
    "195": ["ptFaction", "ptNone", "ptNone"],
    "197": ["ptFaction", "ptNone", "ptNone"],
    "199": ["ptFaction", "ptNone", "ptNone"],
    "203": ["ptNone", "ptNone", "ptNone"],
    "214": ["ptMagicEffect", "ptNone", "ptNone"],
    "215": ["ptNone", "ptNone", "ptNone"],
    "219": ["ptNone", "ptNone", "ptNone"],
    "223": ["ptMagicItem", "ptNone", "ptNone"],
    "224": ["ptNone", "ptNone", "ptNone"],
    "225": ["ptNone", "ptNone", "ptNone"],
    "226": ["ptNone", "ptNone", "ptNone"],
    "227": ["ptNone", "ptNone", "ptNone"],
    "228": ["ptClass", "ptNone", "ptNone"],
    "229": ["ptNone", "ptNone", "ptNone"],
    "230": ["ptCell", "ptObjectReference", "ptNone"],
    "235": ["ptNone", "ptNone", "ptNone"],
    "237": ["ptNone", "ptNone", "ptNone"],
    "242": ["ptNone", "ptNone", "ptNone"],
    "244": ["ptNone", "ptNone", "ptNone"],
    "246": ["ptReferencableObject", "ptNone", "ptNone"],
    "247": ["ptFormType", "ptNone", "ptNone"],
    "248": ["ptScene", "ptNone", "ptNone"],
    "249": ["ptNone", "ptNone", "ptNone"],
    "250": ["ptLocation", "ptNone", "ptNone"],
    "254": ["ptNone", "ptNone", "ptNone"],
    "255": ["ptNone", "ptNone", "ptNone"],
    "258": ["ptActor", "ptAssociationType", "ptNone"],
    "259": ["ptActor", "ptNone", "ptNone"],
    "261": ["ptActor", "ptNone", "ptNone"],
    "262": ["ptFormList", "ptNone", "ptNone"],
    "263": ["ptNone", "ptNone", "ptNone"],
    "264": ["ptMagicItem", "ptNone", "ptNone"],
    "265": ["ptNone", "ptNone", "ptNone"],
    "266": ["ptNone", "ptNone", "ptNone"],
    "267": ["ptNone", "ptNone", "ptNone"],
    "274": ["ptNone", "ptNone", "ptNone"],
    "277": ["ptActorValue", "ptNone", "ptNone"],
    "278": ["ptOwner", "ptNone", "ptNone"],
    "280": ["ptCell", "ptOwner", "ptNone"],
    "282": ["ptNone", "ptNone", "ptNone"],
    "285": ["ptNone", "ptNone", "ptNone"],
    "286": ["ptNone", "ptNone", "ptNone"],
    "287": ["ptNone", "ptNone", "ptNone"],
    "288": ["ptNone", "ptNone", "ptNone"],
    "289": ["ptInteger", "ptNone", "ptNone"],
    "300": ["ptNone", "ptNone", "ptNone"],
    "304": ["ptNone", "ptNone", "ptNone"],
    "305": ["ptNone", "ptNone", "ptNone"],
    "306": ["ptNone", "ptNone", "ptNone"],
    "309": ["ptNone", "ptNone", "ptNone"],
    "310": ["ptWorldSpace", "ptNone", "ptNone"],
    "312": ["ptMiscStat", "ptNone", "ptNone"],
    "313": ["ptNone", "ptNone", "ptNone"],
    "314": ["ptNone", "ptNone", "ptNone"],
    "315": ["ptNone", "ptNone", "ptNone"],
    "318": ["ptNone", "ptNone", "ptNone"],
    "320": ["ptNone", "ptNone", "ptNone"],
    "323": ["ptNone", "ptNone", "ptNone"],
    "325": ["ptPackdata", "ptNone", "ptNone"],
    "327": ["ptNone", "ptNone", "ptNone"],
    "329": ["ptNone", "ptNone", "ptNone"],
    "332": ["ptNone", "ptNone", "ptNone"],
    "338": ["ptNone", "ptNone", "ptNone"],
    "339": ["ptNone", "ptNone", "ptNone"],
    "353": ["ptNone", "ptNone", "ptNone"],
    "354": ["ptNone", "ptNone", "ptNone"],
    "358": ["ptNone", "ptNone", "ptNone"],
    "359": ["ptLocation", "ptNone", "ptNone"],
    "360": ["ptAlias", "ptNone", "ptNone"],
    "361": ["ptNone", "ptNone", "ptNone"],
    "362": ["ptKeyword", "ptNone", "ptNone"],
    "365": ["ptNone", "ptNone", "ptNone"],
    "366": ["ptFaction", "ptNone", "ptNone"],
    "367": ["ptNone", "ptNone", "ptNone"],
    "368": ["ptInteger", "ptNone", "ptNone"],
    "370": ["ptActor", "ptNone", "ptNone"],
    "372": ["ptFormList", "ptNone", "ptNone"],
    "373": ["ptFaction", "ptNone", "ptNone"],
    "375": ["ptFactionOpt", "ptNone", "ptNone"],
    "376": ["ptFactionOpt", "ptNone", "ptNone"],
    "378": ["ptShout", "ptNone", "ptNone"],
    "381": ["ptInteger", "ptNone", "ptNone"],
    "390": ["ptNone", "ptNone", "ptNone"],
    "391": ["ptNone", "ptNone", "ptNone"],
    "396": ["ptNone", "ptNone", "ptNone"],
    "397": ["ptInteger", "ptNone", "ptNone"],
    "398": ["ptFormList", "ptNone", "ptNone"],
    "402": ["ptNone", "ptNone", "ptNone"],
    "403": ["ptObjectReference", "ptNone", "ptNone"],
    "407": ["ptVATSValueFunction", "ptVATSValueParam", "ptNone"],
    "408": ["ptActor", "ptNone", "ptNone"],
    "409": ["ptFormList", "ptNone", "ptNone"],
    "410": ["ptFaction", "ptFaction", "ptNone"],
    "414": ["ptObjectReference", "ptNone", "ptNone"],
    "415": ["ptNone", "ptNone", "ptNone"],
    "416": ["ptNone", "ptNone", "ptNone"],
    "426": ["ptVoiceType", "ptNone", "ptNone"],
    "427": ["ptNone", "ptNone", "ptNone"],
    "429": ["ptNone", "ptNone", "ptNone"],
    "430": ["ptNone", "ptNone", "ptNone"],
    "432": ["ptFormType", "ptNone", "ptNone"],
    "434": ["ptNone", "ptNone", "ptNone"],
    "435": ["ptNone", "ptNone", "ptNone"],
    "437": ["ptInteger", "ptNone", "ptNone"],
    "444": ["ptFormList", "ptNone", "ptNone"],
    "445": ["ptEncounterZone", "ptNone", "ptNone"],
    "446": ["ptAxis", "ptNone", "ptNone"],
    "447": ["ptVariableName", "ptNone", "ptNone"],
    "448": ["ptPerk", "ptInteger", "ptNone"],
    "449": ["ptActor", "ptNone", "ptNone"],
    "450": ["ptIdleForm", "ptNone", "ptNone"],
    "453": ["ptNone", "ptNone", "ptNone"],
    "454": ["ptNone", "ptNone", "ptNone"],
    "458": ["ptNone", "ptNone", "ptNone"],
    "459": ["ptFactionOpt", "ptNone", "ptNone"],
    "463": ["ptObjectReference", "ptNone", "ptNone"],
    "465": ["ptKeyword", "ptNone", "ptNone"],
    "470": ["ptNone", "ptNone", "ptNone"],
    "473": ["ptAlignment", "ptNone", "ptNone"],
    "476": ["ptNone", "ptNone", "ptNone"],
    "477": ["ptActor", "ptNone", "ptNone"],
    "479": ["ptEquipType", "ptNone", "ptNone"],
    "487": ["ptNone", "ptNone", "ptNone"],
    "488": ["ptNone", "ptNone", "ptNone"],
    "491": ["ptNone", "ptNone", "ptNone"],
    "493": ["ptKnowable", "ptNone", "ptNone"],
    "494": ["ptActorValue", "ptNone", "ptNone"],
    "495": ["ptNone", "ptNone", "ptNone"],
    "497": ["ptNone", "ptNone", "ptNone"],
    "499": ["ptNone", "ptNone", "ptNone"],
    "500": ["ptNone", "ptNone", "ptNone"],
    "501": ["ptKeyword", "ptNone", "ptNone"],
    "503": ["ptNone", "ptNone", "ptNone"],
    "508": ["ptNone", "ptNone", "ptNone"],
    "513": ["ptActor", "ptNone", "ptNone"],
    "515": ["ptObjectReference", "ptNone", "ptNone"],
    "516": ["ptObjectReference", "ptNone", "ptNone"],
    "517": ["ptObjectReference", "ptNone", "ptNone"],
    "518": ["ptObjectReference", "ptNone", "ptNone"],
    "519": ["ptNone", "ptNone", "ptNone"],
    "520": ["ptNone", "ptNone", "ptNone"],
    "521": ["ptNone", "ptNone", "ptNone"],
    "522": ["ptObjectReference", "ptNone", "ptNone"],
    "523": ["ptObjectReference", "ptNone", "ptNone"],
    "524": ["ptObjectReference", "ptNone", "ptNone"],
    "525": ["ptObjectReference", "ptNone", "ptNone"],
    "528": ["ptCriticalStage", "ptNone", "ptNone"],
    "530": ["ptNone", "ptNone", "ptNone"],
    "533": ["ptFaction", "ptNone", "ptNone"],
    "534": ["ptFaction", "ptNone", "ptNone"],
    "535": ["ptFaction", "ptNone", "ptNone"],
    "543": ["ptQuest", "ptNone", "ptNone"],
    "547": ["ptNone", "ptNone", "ptNone"],
    "550": ["ptScene", "ptInteger", "ptNone"],
    "552": ["ptMagicItem", "ptNone", "ptNone"],
    "554": ["ptNone", "ptNone", "ptNone"],
    "555": ["ptNone", "ptNone", "ptNone"],
    "560": ["ptKeyword", "ptNone", "ptNone"],
    "561": ["ptRefType", "ptNone", "ptNone"],
    "562": ["ptKeyword", "ptNone", "ptNone"],
    "563": ["ptRefType", "ptNone", "ptNone"],
    "565": ["ptLocation", "ptNone", "ptNone"],
    "566": ["ptAlias", "ptNone", "ptNone"],
    "567": ["ptAlias", "ptNone", "ptNone"],
    "568": ["ptNone", "ptNone", "ptNone"],
    "569": ["ptNone", "ptNone", "ptNone"],
    "570": ["ptCastingSource", "ptNone", "ptNone"],
    "571": ["ptCastingSource", "ptNone", "ptNone"],
    "572": ["ptCastingSource", "ptNone", "ptNone"],
    "574": ["ptNone", "ptNone", "ptNone"],
    "576": ["ptEvent", "ptEventData", "ptNone"],
    "577": ["ptObjectReference", "ptObjectReference", "ptNone"],
    "579": ["ptShout", "ptNone", "ptNone"],
    "580": ["ptNone", "ptNone", "ptNone"],
    "584": ["ptObjectReference", "ptAxis", "ptNone"],
    "589": ["ptNone", "ptNone", "ptNone"],
    "590": ["ptNone", "ptNone", "ptNone"],
    "591": ["ptLocation", "ptRefType", "ptNone"],
    "592": ["ptLocation", "ptRefType", "ptNone"],
    "594": ["ptNone", "ptNone", "ptNone"],
    "595": ["ptMagicItem", "ptCastingSource", "ptNone"],
    "596": ["ptCastingSource", "ptKeyword", "ptNone"],
    "597": ["ptCastingSource", "ptNone", "ptNone"],
    "598": ["ptAlias", "ptNone", "ptNone"],
    "600": ["ptAlias", "ptRefType", "ptNone"],
    "601": ["ptAlias", "ptRefType", "ptNone"],
    "602": ["ptWardState", "ptNone", "ptNone"],
    "603": ["ptObjectReference", "ptKeyword", "ptNone"],
    "604": ["ptAlias", "ptKeyword", "ptNone"],
    "605": ["ptAlias", "ptLocation", "ptNone"],
    "606": ["ptLocation", "ptKeyword", "ptNone"],
    "608": ["ptAlias", "ptKeyword", "ptNone"],
    "610": ["ptAlias", "ptKeyword", "ptNone"],
    "611": ["ptPackdata", "ptNone", "ptNone"],
    "612": ["ptInteger", "ptNone", "ptNone"],
    "613": ["ptFurnitureAnim", "ptNone", "ptNone"],
    "614": ["ptFurnitureEntry", "ptNone", "ptNone"],
    "615": ["ptNone", "ptNone", "ptNone"],
    "616": ["ptNone", "ptNone", "ptNone"],
    "617": ["ptAssociationType", "ptNone", "ptNone"],
    "618": ["ptNone", "ptNone", "ptNone"],
    "619": ["ptAxis", "ptNone", "ptNone"],
    "620": ["ptAxis", "ptNone", "ptNone"],
    "621": ["ptNone", "ptNone", "ptNone"],
    "622": ["ptAxis", "ptNone", "ptNone"],
    "623": ["ptNone", "ptNone", "ptNone"],
    "624": ["ptObjectReference", "ptNone", "ptNone"],
    "625": ["ptLocation", "ptNone", "ptNone"],
    "626": ["ptAlias", "ptNone", "ptNone"],
    "627": ["ptNone", "ptNone", "ptNone"],
    "629": ["ptQuest", "ptVariableName", "ptNone"],
    "630": ["ptObjectReference", "ptVariableName", "ptNone"],
    "631": ["ptNone", "ptNone", "ptNone"],
    "632": ["ptNone", "ptNone", "ptNone"],
    "633": ["ptNone", "ptNone", "ptNone"],
    "635": ["ptNone", "ptNone", "ptNone"],
    "636": ["ptNone", "ptNone", "ptNone"],
    "637": ["ptNone", "ptNone", "ptNone"],
    "638": ["ptNone", "ptNone", "ptNone"],
    "639": ["ptObjectReference", "ptFloat", "ptNone"],
    "640": ["ptActorValue", "ptNone", "ptNone"],
    "641": ["ptNone", "ptNone", "ptNone"],
    "642": ["ptNone", "ptNone", "ptNone"],
    "644": ["ptFurnitureAnim", "ptNone", "ptNone"],
    "645": ["ptNone", "ptNone", "ptNone"],
    "646": ["ptNone", "ptNone", "ptNone"],
    "647": ["ptNone", "ptNone", "ptNone"],
    "650": ["ptObjectReference", "ptKeyword", "ptNone"],
    "651": ["ptKeyword", "ptNone", "ptNone"],
    "652": ["ptObjectReference", "ptNone", "ptNone"],
    "654": ["ptNone", "ptNone", "ptNone"],
    "655": ["ptNone", "ptNone", "ptNone"],
    "656": ["ptNone", "ptNone", "ptNone"],
    "657": ["ptNone", "ptNone", "ptNone"],
    "659": ["ptNone", "ptNone", "ptNone"],
    "660": ["ptKeyword", "ptNone", "ptNone"],
    "664": ["ptCastingSource", "ptNone", "ptNone"],
    "672": ["ptNone", "ptNone", "ptNone"],
    "673": ["ptNone", "ptNone", "ptNone"],
    "674": ["ptNone", "ptNone", "ptNone"],
    "675": ["ptVariableName", "ptNone", "ptNone"],
    "676": ["ptNone", "ptNone", "ptNone"],
    "678": ["ptActor", "ptNone", "ptNone"],
    "680": ["ptNone", "ptNone", "ptNone"],
    "681": ["ptActorValue", "ptNone", "ptNone"],
    "682": ["ptKeyword", "ptNone", "ptNone"],
    "683": ["ptNone", "ptNone", "ptNone"],
    "684": ["ptAxis", "ptNone", "ptNone"],
    "691": ["ptKeyword", "ptNone", "ptNone"],
    "692": ["ptAdvanceAction", "ptNone", "ptNone"],
    "693": ["ptKeyword", "ptNone", "ptNone"],
    "694": ["ptNone", "ptNone", "ptNone"],
    "696": ["ptActorValue", "ptNone", "ptNone"],
    "697": ["ptKeyword", "ptNone", "ptNone"],
    "698": ["ptNone", "ptNone", "ptNone"],
    "699": ["ptKeyword", "ptNone", "ptNone"],
    "700": ["ptNone", "ptNone", "ptNone"],
    "701": ["ptNone", "ptNone", "ptNone"],
    "702": ["ptNone", "ptNone", "ptNone"],
    "703": ["ptNone", "ptNone", "ptNone"],
    "704": ["ptNone", "ptNone", "ptNone"],
    "705": ["ptActor", "ptNone", "ptNone"],
    "706": ["ptCastingSource", "ptNone", "ptNone"],
    "707": ["ptKeyword", "ptNone", "ptNone"],
    "709": ["ptNone", "ptNone", "ptNone"],
    "710": ["ptNone", "ptNone", "ptNone"],
    "711": ["ptNone", "ptNone", "ptNone"],
    "713": ["ptPerk", "ptNone", "ptNone"],
    "714": ["ptNone", "ptNone", "ptNone"],
    "715": ["ptNone", "ptNone", "ptNone"],
    "716": ["ptNone", "ptNone", "ptNone"],
    "718": ["ptNone", "ptNone", "ptNone"],
    "719": ["ptActor", "ptNone", "ptNone"],
    "720": ["ptObjectReference", "ptNone", "ptNone"],
    "721": ["ptNone", "ptNone", "ptNone"],
    "722": ["ptKeyword", "ptNone", "ptNone"],
    "723": ["ptNone", "ptNone", "ptNone"],
    "724": ["ptNone", "ptNone", "ptNone"],
    "725": ["ptNone", "ptNone", "ptNone"],
    "726": ["ptNone", "ptNone", "ptNone"],
    "730": ["ptNone", "ptNone", "ptNone"],
    "731": ["ptNone", "ptNone", "ptNone"],
    "732": ["ptNone", "ptNone", "ptNone"],
    "733": ["ptNone", "ptNone", "ptNone"],
    "734": ["ptNone", "ptNone", "ptNone"],
    "735": ["ptNone", "ptNone", "ptNone"],
    "1024": ["ptNone", "ptNone", "ptNone"],
    "1025": ["ptNone", "ptNone", "ptNone"],
    "1026": ["ptNone", "ptNone", "ptNone"],
    "1027": ["ptNone", "ptNone", "ptNone"],
    "1028": ["ptNone", "ptNone", "ptNone"],
  },
};
