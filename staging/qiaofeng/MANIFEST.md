# BE-1 乔峰 · 代笔取件套（基线树号 `40a04b40a73d8aa168ac5c14ccf30018825095f1`）

| 文件 | sha256 | 字节(`wc -c`) | 行(`wc -l`) |
|---|---|---|---|
| `be1-def-a3-s9merged-v1.patch` | `c1aea028cb458594b3c82c15eb0ceca091d52d81cec4993c9a434e777c4ab23a` | 18246 | 222 |
| `be1-def-a3-demo-reset-gate-v2.patch` | `d34d0be9af3b5fedc911a94da6f4ccf93488916d5135fca76e7620c914be12e6` | 17936 | 220 |
| `be1-def-s9counts-v1.patch` | `bac4e7a2b6508e77f019b2c320857b77159187d709aa7b823b4300637e32443d` | 2255 | 13 |
| `be1-section9-deleted-tables-audit-v2-95aba44.md` | `540eec8260fc376ca9b69952d9ef460c0919b5455452aceaadbea1d487acd109` | 21056 | 189 |
| `be1-def-a2-lesson-selfconsistency-v1.patch` | `f59c36acae3e02b0673494301bda2096d49f1f663335f6e588aff2f3783cd53b` | 37757 | 141 |

取证：三枚补丁均在 `95aba44 / 336fcf5 / 9132734 / 2d2c055 / 40a04b4` 五枚树号上 pre-image 逐枚 blob 全等；
`merged` 件真 apply 后 `03-api-admin.md` post＝`a666d28243b71292090101b10781a99472f520be`／662 行（LF 口径），
`:316` 含 `dictTypes: 15, configs: 17`；「演示重置约束（案三改两因，指向 §9）」行落 post `:638`。
C6：本套件体零凭据值（yml hunk 上下文只含 `justauth.address` 变量引用与 `AGENT_ALLOWED_TABLES: ""`）。
本分支仅为取件通道：**不合入 `develop`、不提 PR、不改任何源码**。
