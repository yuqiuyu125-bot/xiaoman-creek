const forms: Record<string, string> = {
  晴: "M12 1v3M1 12h3M12 20v3M20 12h3M4 4l2 2M18 18l2 2M4 20l2-2M18 6l2-2 M5 12a7 7 0 1 0 14 0a7 7 0 1 0-14 0",
  雨: "M3 14Q0 6 7 7Q11 0 17 7Q24 6 22 14Z M7 17l-1 4M13 17l-1 4M19 17l-1 4",
  雪: "M12 2v20M3 7l18 10M3 17L21 7M9 3l3 3 3-3M9 21l3-3 3 3",
  金: "M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0M9 9h6v6H9Z",
  设置: "M9 2h6l1 3 4 1 2 5-3 2 1 5-4 3-4-2-4 2-4-3 1-5-3-2 2-5 4-1Z M8 12a4 4 0 1 0 8 0a4 4 0 1 0-8 0",
  农场: "M4 10v11h16V10L12 3Z M2 11L12 2l10 9M9 21v-8h6v8",
  订单: "M4 4H20V22H4Z M8 2h8v5H8Z M8 11h8M8 15h6M8 18h4",
  集市: "M4 10v11h16V10M2 11l3-8h14l3 8q-2 3-5 0-2 3-5 0-2 3-5 0-3 3-5 0M8 5l-1 6M16 5l1 6M12 4v7M2 18h20",
  背包: "M9 6V2h6v4 M4 11Q4 5 8 5H16Q20 5 20 11V21H4Z M7 14h10v7H7Z M4 10h16",
  收工: "M18 16A10 10 0 0 1 9 2A10 10 0 1 0 22 15Z M18 3v7M15 6h6",
  播种: "M7 3h10l-2 5 5 8q2 6-5 6H8q-7 0-4-6l5-8Z M7 8h10M9 17q-2-5 6-5 0 7-6 5Z",
  浇水: "M9 8h11v12H9L2 10l2-2 5 6Z M11 8Q14-3 19 8M20 11q6 3 0 6",
  采收: "M2 21L13 9l3 3L5 23Z M7 3Q24-1 20 16L14 9Z",
  提篮: "M2 10h20l-3 11H5Z M6 10Q12-5 18 10M9 14v4M15 14v4",
  信: "M2 5h20v15H2Z M2 6l10 8L22 6",
};
export const icon = (n: string) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24"><path stroke="#593825" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" fill="' +
  (["金", "晴", "收工"].includes(n)
    ? "#ffca45"
    : ["浇水", "设置", "雨"].includes(n)
      ? "#88c8cf"
      : ["订单", "信", "雪", "采收"].includes(n)
        ? "#fff7d6"
        : ["集市", "农场"].includes(n)
          ? "#f18c55"
          : "#e8ae60") +
  '" fill-rule="evenodd" d="' +
  forms[n] +
  '"/></svg>';
