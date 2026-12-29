/* Numbers copied from the paper: tables/table_v5.tex (Table 1) and tables/table_flow.tex (Table 2).
   [SR %, dsteps % vs Plain DP on jointly solved pairs, 95% CI excludes 0]. */
window.NSAC_DATA = {
  T1_METHODS: ["TAC-MC", "TAC-TD", "DP-AWR", "QC-FQL", "NSAC", "NSAC+TAC-TD"],
  T1: [
    ["Transport mh250", 60.1, [[63.9, -4.5, true], [67.3, -9.6, true], [55.8, -4.1, true], [6.4, 25.2, true], [61.9, -5.6, true], [59.3, -12.4, true]]],
    ["Transport mh250 + ph25", 62.3, [[63.6, -5.3, true], [62.8, -7.7, true], [54.1, -5.3, true], [9.2, 22.5, true], [60.7, -8.8, true], [57.9, -14.4, true]]],
    ["Transport mh250 + ph50", 63.7, [[66.2, -6.8, true], [63.9, -12.6, true], [57.3, -4.1, true], [5.9, 21.5, true], [63.9, -13.1, true], [66.3, -20.9, true]]],
    ["Square mh250", 72.0, [[73.8, -8.8, true], [77.0, -7.7, true], [57.1, -0.9, false], [42.5, 21.0, true], [70.6, -8.4, true], [72.8, -16.5, true]]],
    ["Square mh250 + ph25", 73.0, [[74.8, -12.7, true], [73.1, -14.2, true], [55.2, -1.6, false], [40.7, 13.2, true], [71.0, -15.4, true], [68.9, -18.6, true]]],
    ["Square mh250 + ph50", 74.7, [[77.2, -13.8, true], [75.3, -9.9, true], [60.4, -8.9, true], [49.9, 8.9, true], [71.0, -14.3, true], [72.8, -21.8, true]]],
    ["Can mh250", 93.3, [[94.6, -10.3, true], [93.5, -11.9, true], [93.5, -9.5, true], [83.4, 6.0, true], [93.3, -10.2, true], [92.7, -14.6, true]]],
    ["Can mh250 + ph25", 93.7, [[94.7, -10.0, true], [96.4, -8.4, true], [91.1, -11.3, true], [89.1, 2.2, false], [92.9, -11.4, true], [95.1, -13.0, true]]],
    ["Can mh250 + ph50", 93.3, [[95.1, -10.1, true], [94.0, -10.1, true], [95.6, -12.1, true], [88.1, 5.1, true], [92.3, -12.4, true], [94.3, -17.0, true]]],
    ["LIBERO task 8", 60.2, [[68.7, -7.4, true], [66.0, -9.8, true], [57.3, -8.0, true], [69.4, -16.9, true], [67.0, -10.5, true], [62.3, -23.5, true]]],
    ["LIBERO task 3", 71.0, [[79.5, -5.9, true], [75.8, -3.0, true], [72.0, 0.3, false], [59.0, -1.9, false], [77.1, -1.7, false], [78.0, -2.1, false]]],
    ["LIBERO task 9", 76.2, [[79.2, -10.6, true], [82.1, -8.8, true], [80.7, -4.3, true], [66.8, -4.8, true], [78.0, -7.6, true], [80.4, -10.7, true]]]
  ],
  T1_AVG: [74.5, [[77.6, -8.8, true], [77.3, -9.5, true], [69.2, -5.8, true], [50.9, 8.5, true], [75.0, -9.9, true], [75.1, -15.5, true]]],
  T2_COLS: ["NSAC", "TAC-TD", "NSAC+TAC-TD"],
  T2: [
    ["OCBench hanoi (flow BC)", 94.0, [[97.3, -10.0, true], [95.1, -13.7, true], [96.1, -15.3, true]]],
    ["OCBench block, single (flow BC)", 79.6, [[83.0, -2.0, true], [81.8, -3.0, true], [87.4, -6.9, true]]],
    ["π0.5 fine-tune, transport mh250", 66.9, [[60.9, -0.1, false], [62.9, -3.4, false], [63.8, -4.5, true]]],
    ["π0.5 fine-tune, LIBERO task 8", 70.7, [[78.0, -10.3, true], [76.0, -1.3, false], [79.1, -12.1, true]]],
    ["π0.5 fine-tune, LIBERO task 9", 82.9, [[82.2, -1.4, false], [80.9, -2.5, false], [82.2, -5.3, true]]]
  ],
  SIM_TASKS: [
    ["square", "Square"], ["can", "Can"], ["transport", "Transport"], ["libero_task3", "LIBERO 3"],
    ["libero_task8", "LIBERO 8"], ["libero_task9", "LIBERO 9"], ["ocb_hanoi", "OCBench hanoi"], ["ocb_block", "OCBench block"]
  ]
};
