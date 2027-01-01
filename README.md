# CINsight

Check Indian CIN and LLPIN formats in the browser. Paste one identifier per line or select **Load sample**, then **Validate**. Inputs stay in memory. No backend, database or MCA requests are involved.

## Run locally

Use Node.js 22.12+ and npm. Run `npm ci`, then `npm run dev`. Run `npm test` for Vitest and `npm run build` for strict TypeScript checks and the Vite production bundle in `dist/`. Use `npm run preview` to inspect that build.

## Bulk workflow

1. Paste identifiers or drop/select a UTF-8 CSV, TXT or Excel workbook (.xlsx). Check the column and header setting against the first five nonblank entries. **Use identifiers** replaces the editor contents. Cancel leaves existing work intact. Select **Validate** when ready.
2. Choose All, Valid, Invalid, Companies or LLPs. Search within the filter by identifier, state, incorporation year or company type. The summary always describes the full batch.
3. Select an identifier with a chevron to inspect its segments and any duplicate line numbers across all pages. Case and surrounding spaces do not distinguish duplicates. Repetition alone never invalidates a format.
4. **Edit line** selects the corresponding input for correction. After editing, select **Validate** to refresh the results. **Copy invalid** copies the original invalid entries, one per line.
5. Open **Export** and choose **Excel** or **CSV** to download decoded values, validation errors, original and normalized identifiers, line numbers, occurrence counts and the first line of each duplicate group. Copy and export cover all matching pages in input order. Reset the filters for the full batch.

### File and browser limits

- Import one file at a time, up to 5 MiB, 50,000 rows and 100 columns. The first worksheet is used. Convert legacy .xls or encrypted workbooks to unencrypted .xlsx first. Use text cells to preserve leading zeros. Each selected cell must fit on one line. Editor line numbers start after any skipped header.
- TXT is one value per line. CSV supports quoted fields and comma, semicolon or tab separators. Review the preview for ambiguous headers or separators.
- Excel exports use literal text cells, frozen headers and column filters. CSV quotes fields and prefixes formula-like strings with an apostrophe. Use Excel for exact text fidelity. Excel cells are limited to 32,767 characters.
- File jobs time out after 45 seconds. Large workbooks can still exhaust browser memory. The clipboard requires browser permission and a secure context such as HTTPS or localhost.

## System architecture

CINsight runs entirely in the browser. React keeps the input and results in memory. Validation runs on the main thread, while Web Workers handle file imports and exports.

```mermaid
flowchart TD
    Paste["Type or paste identifiers"] --> Editor["Review and edit input"]
    Import["Import file<br/>XLSX, CSV or TXT"] --> Editor
    Editor --> Validate["Validate CIN and LLPIN<br/>Flag duplicates"]
    Codes["State and company<br/>type codes"] -.-> Validate
    Validate --> Results["Review results<br/>Search, filter and inspect errors"]
    Results --> Copy["Copy invalid entries"]
    Results --> Export["Export results<br/>Excel or CSV"]

    classDef core fill:#e4f5f0,stroke:#08776a,color:#124c45
    classDef supporting fill:#f7f9fb,stroke:#94a3b8,color:#26394f
    class Editor,Validate,Results core
    class Paste,Import,Codes,Copy,Export supporting
```

Select **Edit line** to correct an entry, then validate again. Copy and export use all matching rows across pages.

### Module responsibilities

- `src/services/validation.ts` exposes pure single-entry and batch validators. The caller supplies the year so tests stay deterministic.
- `src/data/codes.ts` holds the code tables. `src/types.ts` defines the result and source line fields. An empty error list means valid format.
- `src/App.tsx` owns input and results. Editing clears stale results. React components in `src/components/` render the Tailwind interface and limit output to 50 entries per page. Validation runs synchronously across the entire batch.
- `src/services/segments.ts` shares segment parsing with the breakdown. `results.ts` handles filtering, decoded fields and clipboard text. Each duplicate group shares one array of line numbers.
- `src/services/files.ts` runs imports and exports in a local worker. `importFile.ts` and `exportFile.ts` use Papa Parse for CSV and load ExcelJS on demand. No file contents leave the browser.
- `tests/validation.test.ts` covers individual segments, historical codes, malformed text, normalization, line order and a 20,000-entry batch. `tests/workflow.test.ts` covers file handling, formula protection, duplicate groups, breakdowns, filters and copy selection.

## Rules and evidence

Trim surrounding whitespace, uppercase ASCII letters and skip blank lines. Keep duplicates and original line numbers. Reject internal whitespace. For malformed input, length and recognizable prefixes guide the error messages. A candidate entity type is only a format inference.

The [MCA metadata dictionary](https://www.mcacdm.nic.in/docs/metadata.pdf#page=1) specifies these 21 CIN positions. Each segment is checked independently after the length check.

| Positions | Check |
| --- | --- |
| 1 | L for listed or U for unlisted |
| 2–6 | Five industry digits |
| 7–8 | Recognized two-letter state or territory code |
| 9–12 | Four digits, positive and no later than the browser's current year |
| 13–15 | Recognized three-letter company type |
| 16–21 | Six registration digits, including leading zeros |

The [MCA LLP register](https://www.mca.gov.in/Ministry/pdf/List%20of%20LLPs-2009.pdf#page=1) illustrates the domestic LLPIN pattern, three ASCII letters, a literal hyphen and four digits. State and incorporation year are not encoded. Company listing and company type do not apply.

### Lookup coverage

- The [Annual Survey of Industries manual, §3.3.3](https://des2.mahaonline.gov.in/files/survey/ASI_Manual_2023-24.pdf#page=23) supplies ownership codes including GAP/GAT, ULL/ULT and the historical Section 25 category NPL. Its foreign company definitions for FLC and FTC take precedence over conflicting private guides. MCA metadata also identifies OPC.
- The MCA dictionary describes the state field without a full code list. [Ofin Legal](https://ofinlegal.com/tools-calculators/cin-llpin-lookup/) supplies the base table, including DD and DN as separate historical territories. [CS Pratik Shah](https://learn.cspratik.com/docs/other-resources/state-codes-cin-format/) and [Inspex](https://www.inspex.in/what-is-cin) document variants. The checker accepts CT/CG, OR/OD, TG/TS and UR/UT. These secondary sources do not establish which variants MCA currently issues.

**Limits** — A valid format does not confirm MCA registration, current listing, ownership or active status. Industry and registration numbers are checked for digit count only. Year checks exclude zero and future years without attempting historical plausibility. Unknown codes fail the local lookup and should be checked against MCA records. Very large inputs may briefly occupy the browser's main thread.
