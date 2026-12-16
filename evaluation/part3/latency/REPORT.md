| run | n | ours total ms (median / p90 / mean) | baseline first token ms | baseline whole completion ms | fallback spans | ms per span (timer) | ms per span (reader) |
|---|---|---|---|---|---|---|---|
| er_lat_released_r1 | 50/50 | 20.0 / 106.8 / 44.8 | 61.8 / 65.3 / 61.8 | 2296.5 / 3969.3 / 2560.2 | 11 | 50.2 | 50.1 |
| er_lat_released_r2 | 50/50 | 19.7 / 106.6 / 44.5 | 61.9 / 65.6 / 62.9 | 2294.9 / 3967.6 / 2555.4 | 11 | 49.8 | 49.8 |
| er_lat_released_r3 | 50/50 | 19.7 / 107.2 / 44.9 | 62.0 / 65.3 / 63.0 | 2312.6 / 3973.4 / 2556.3 | 11 | 50.0 | 49.9 |
| **er_lat_released pooled** | 150/150 | 19.8 / 106.7 / 44.7 | 61.9 / 65.3 / 62.6 | 2310.8 / 3972.3 / 2557.3 | 33 | 50.0 | 49.9 |
| er_lat_test_r1 | 511/511 | 18.5 / 81.4 / 41.0 | 62.1 / 65.5 / 63.4 | 2591.8 / 4741.9 / 2979.0 | 34 | 41.2 | 41.1 |
| er_lat_test_r2 | 511/511 | 18.3 / 81.0 / 40.8 | 62.1 / 65.5 / 63.5 | 2588.5 / 4791.6 / 2973.7 | 34 | 41.1 | 41.0 |
| er_lat_test_r3 | 511/511 | 18.5 / 82.0 / 41.2 | 62.0 / 65.4 / 63.4 | 2590.2 / 4741.5 / 2978.4 | 34 | 41.1 | 41.0 |
| **er_lat_test pooled** | 1533/1533 | 18.5 / 81.4 / 41.0 | 62.1 / 65.5 / 63.4 | 2590.2 / 4781.6 / 2977.0 | 102 | 41.1 | 41.0 |

er_lat_released_r1: gpu NVIDIA A100-SXM4-80GB, load 37.16 s, fallback warm-up 8.8 s, same_as_scored ours None/None, sarvam None/None
  er_lat_released_r1 hi-en: ours 20.5 / 138.5 / 50.9; baseline first 61.4 / 64.8 / 61.2, whole 2031.4 / 3487.3 / 2391.9
  er_lat_released_r1 ta-en: ours 18.8 / 88.5 / 38.7; baseline first 61.9 / 65.3 / 62.4, whole 2324.7 / 4264.1 / 2728.4
er_lat_released_r2: gpu NVIDIA A100-SXM4-80GB, load 37.08 s, fallback warm-up 8.9 s, same_as_scored ours None/None, sarvam None/None
  er_lat_released_r2 hi-en: ours 20.8 / 138.3 / 50.6; baseline first 62.0 / 65.5 / 63.1, whole 2030.2 / 3485.8 / 2375.8
  er_lat_released_r2 ta-en: ours 18.8 / 87.2 / 38.5; baseline first 61.9 / 65.6 / 62.8, whole 2323.3 / 4261.1 / 2735.0
er_lat_released_r3: gpu NVIDIA A100-SXM4-80GB, load 37.97 s, fallback warm-up 9.2 s, same_as_scored ours None/None, sarvam None/None
  er_lat_released_r3 hi-en: ours 20.7 / 140.9 / 51.1; baseline first 62.1 / 65.3 / 63.2, whole 2033.3 / 3472.8 / 2379.4
  er_lat_released_r3 ta-en: ours 18.8 / 87.8 / 38.7; baseline first 61.9 / 65.3 / 62.9, whole 2326.9 / 4268.0 / 2733.2
er_lat_released: ours gave the same text in every repeat for 50/50 replies
er_lat_test_r1: gpu NVIDIA A100-SXM4-80GB, load 36.33 s, fallback warm-up 8.8 s, same_as_scored ours None/None, sarvam None/None
  er_lat_test_r1 hi-en: ours 20.8 / 81.3 / 46.3; baseline first 62.0 / 65.2 / 62.7, whole 2180.4 / 3497.6 / 2467.1
  er_lat_test_r1 ta-en: ours 17.9 / 81.2 / 35.4; baseline first 65.0 / 65.6 / 64.1, whole 3384.5 / 5461.3 / 3526.3
er_lat_test_r2: gpu NVIDIA A100-SXM4-80GB, load 37.83 s, fallback warm-up 9.1 s, same_as_scored ours None/None, sarvam None/None
  er_lat_test_r2 hi-en: ours 20.7 / 80.9 / 45.9; baseline first 62.0 / 65.2 / 62.8, whole 2177.5 / 3504.3 / 2462.7
  er_lat_test_r2 ta-en: ours 17.9 / 81.0 / 35.3; baseline first 65.1 / 65.6 / 64.1, whole 3352.6 / 5453.1 / 3519.9
er_lat_test_r3: gpu NVIDIA A100-SXM4-80GB, load 38.37 s, fallback warm-up 9.3 s, same_as_scored ours None/None, sarvam None/None
  er_lat_test_r3 hi-en: ours 20.9 / 82.1 / 46.4; baseline first 61.9 / 65.2 / 62.7, whole 2179.9 / 3496.9 / 2466.5
  er_lat_test_r3 ta-en: ours 18.0 / 81.5 / 35.6; baseline first 65.1 / 65.6 / 64.1, whole 3384.3 / 5457.8 / 3525.5
er_lat_test: ours gave the same text in every repeat for 511/511 replies
