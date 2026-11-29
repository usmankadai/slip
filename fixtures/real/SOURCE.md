# Real P6 exports: sources and licences

Every file here is a Primavera P6 export whose source and licence are recorded below. None is a schedule from a client or employer. No bytes were changed: only the folder names differ from the originals, which had spaces. `SHA256SUMS` has a hash for every file; check them with:

```bash
cd fixtures/real && shasum -a 256 -c SHA256SUMS
```

`.gitattributes` marks these files `-text`, so git keeps their CRLF line endings and the hashes stay true.

What they are used for: [decision D28](../../docs/decisions/D28-cpm-against-real-p6-exports.md), with results in [docs/perf.md](../../docs/perf.md).

## `vt-p6-schedules/`: Primavera P6 Schedules, Franco Duran (CC BY 3.0 US)

142 networks created in Primavera P6 16.1 for research on resource-constrained scheduling, 32 to 92 activities each. Academic networks, not a contractor's programme.

| Item | Value |
|---|---|
| Title | Primavera P6 Schedules |
| Author | Diana Franco Duran |
| Year | 2019 |
| Publisher | University Libraries, Virginia Tech |
| DOI | https://doi.org/10.7294/w4-5r6z-d346 |
| Landing page | https://data.lib.vt.edu/articles/dataset/Primavera_P6_Schedules/14099552 |
| Licence | [CC BY 3.0 US](https://creativecommons.org/licenses/by/3.0/us/) |
| Citation | Franco Duran, Diana (2019). Primavera P6 Schedules. University Libraries, Virginia Tech. Dataset. https://doi.org/10.7294/w4-5r6z-d346 |

The files were extracted from two archives on that record, downloaded on 29 November 2026:

| Folder | Archive | Download | Bytes | MD5 | Files |
|---|---|---|---|---|---|
| `rf-0.25/` | `RF = 0.25.zip` | https://ndownloader.figshare.com/files/26590055 | 267,937 | `2f6f18f28d472e2d643839bfc5b366e0` | 30 |
| `rf-0.75/` | `RF = 0.75.zip` | https://ndownloader.figshare.com/files/26590058 | 1,494,951 | `2e0924ce1d18a2988c3dcfd0b735289c` | 112 |

The licence lets anyone share and adapt the material, commercially too, with credit, a link to the licence and a note of any changes. The only change is the folder names. The licence gives no warranty.

## `exupery/MDL4RA.xer`: five-house demo (MIT)

| Item | Value |
|---|---|
| Repository | https://github.com/inigmat/exupery |
| Commit | `b1ef15d17d123f4d55e9bd28095370c2fbe6d343` |
| Path in the repository | `files/schedule/MDL4RA.xer` |
| Licence | MIT, "Copyright (c) 2023 Ilgiz" (the repository's licence; no separate licence for the data was found) |
| Bytes | 78,947 |

A P6 22.12 export, dated 27 July 2023, of the author's five-house building example, described in a [public blog post](https://inigmat.github.io/home/2024/02/24/XER-reading.html). A demo model, not a client schedule.

## Found through

[vmarcetic/xercheck](https://github.com/vmarcetic/xercheck), whose `SOURCES.md` records the same sources. Our hashes for `P01_CPM.xer`, `P02_CPM.xer` and `MDL4RA.xer` match the ones it publishes.
