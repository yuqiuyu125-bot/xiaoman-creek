// Stable indices: saved farms refer to this order.
export const looks = [
  { name: "麦芽", title: "草帽农夫", cost: 0, tint: "#ffd692" },
  { name: "澜音", title: "浪花茶馆", cost: 0, tint: "#b8cef9" },
  { name: "澜音", title: "星夜巡航", cost: 120, tint: "#b4bde6" },
  { name: "澜音", title: "初雪来信", cost: 90, tint: "#c6e8fb" },
  { name: "霜团", title: "云朵幼龙", cost: 180, tint: "#e1cafa" },
  { name: "汐铃", title: "薄荷药师", cost: 60, tint: "#aee7e2" },
  { name: "汐铃", title: "月桂花期", cost: 150, tint: "#dcd1fa" },
  { name: "奶娃", title: "稻田精灵", cost: 0, tint: "#ffe485" },
  { name: "奶娃", title: "赴宴时分", cost: 80, tint: "#e7d2a5" },
  { name: "青川", title: "山野来客", cost: 40, tint: "#bfd4b3" },
  { name: "晚星", title: "流萤长裙", cost: 100, tint: "#ffd6ca" },
];
export function owned(unlocks: number[] | undefined, id: number) {
  return looks[id].cost === 0 || !!unlocks?.includes(id);
}
