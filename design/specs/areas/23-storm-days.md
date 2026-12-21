# 23. Storm days (signature mechanic, June to November)
Real calendar. About 1 day in 7 is a storm day, same for the whole region.

- `stormDay(date)`: months 6-11 only; hash the date string like `areaWeather` does; true for ~14% of days, never two in a row. Test override `MC_STORM`.
- On a storm day: `areaWeather` returns rain for every outdoor area all day; darker tint; title-bar area banner adds "STORM DAY". Inn nurses mention it. Nothing closes, no travel is blocked.
- **Encounters:** optional `storm` table per route (replaces day and night tables that day). Where a route has none, its normal table is used. Same sum-to-100 and level checks in build_data.
- **Beach treasure:** the day after a storm day, 2 glinting tiles on each of `beach`, `coast`, `sugarsand`, `bridges` (random free sand tile, seeded by date), one pickup each: 60% herb_elixir, 25% local pod x2, 13% full_bloom, 2% keystone. Save `stormLoot: {date, taken:[]}`.
```json
{"id": "storm", "storm": {
  "beach": [[13, 25], [24, 25], [60, 20], [127, 20], [14, 10]],
  "lagoon": [[24, 25], [13, 20], [60, 20], [28, 20], [127, 15]],
  "coast": [[127, 25], [128, 15], [13, 20], [122, 20], [60, 20]],
  "beachline": [[60, 35], [127, 20], [62, 20], [64, 15], [5, 10]],
  "prairie": [[60, 25], [111, 20], [77, 15], [71, 20], [73, 20]],
  "bridges": [[142, 25], [143, 20], [127, 20], [14, 20], [129, 15]],
  "glades": [[98, 25], [118, 25], [116, 20], [100, 20], [127, 10]]}}
```
**Talk (rotating Inn line on storm days):** 1 shutters are up, kettle is on. 2 monsters blow in from places I cannot pronounce.
