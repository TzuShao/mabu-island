const LANDMARK_INFO = {
  hub: {
    title: "集合點・鏡面池",
    badge: "⚑",
    color: "#b33a2b",
    desc: "全隊在池邊拍一張「倒影合照」，同時拍到人與水中倒影，作為隊伍頭像。",
    safety: "池邊不奔跑、不探身入水。",
  },
  tung: {
    title: "桐花平台（熱身）",
    badge: "🌸",
    color: "#c86b98",
    desc: "定向教學：教地圖方位、圖例、指北針；熱身遊戲「方位九宮格」。12 月沒有桐花，講油桐用途（木屐、火柴棒、桐油）當冷知識。",
    safety: "",
  },
};
// 任務內容寫死在前端（依站點 id）；後端 state 只提供站點名稱／分數／打卡與繳交狀態。
// 注意：這裡不放任何答案鑰匙，正式判分在後端。
const TASK_CONTENT = {
  s1: {
    taskTitle: "廟宇偵探",
    submitType: "answer",
    safety: "小聲、不攀爬、不觸碰供品。",
    taskDesc:
      "回答 2 題觀察題，關主複核。答對 0 題得 1,500、1 題得 1,750、2 題得 2,000 分。",
    questions: {
      type: "quiz",
      questions: [
        {
          q: "廟門朝向哪個方位？",
          options: ["東", "南", "西", "北", "東南", "西南", "東北", "西北"],
        },
        { q: "廟口有幾隻石獅子？（填共幾隻）" },
      ],
    },
  },
  s2: {
    taskTitle: "迎風箭頭",
    submitType: "photo",
    safety: "草原空曠注意防曬補水。",
    taskDesc: "全隊排成箭頭，指向風的來向拍照上傳。",
  },
  s3: {
    taskTitle: "看見清單",
    submitType: "photo",
    safety: "",
    taskDesc:
      "「米拉 Mira」西文是「看見」。草原有三件石雕，至少拍攝兩件，每張照片至少 2 人入鏡，可多次上傳。",
  },
  s4: {
    taskTitle: "靜思語排序",
    submitType: "answer",
    safety: "塘邊濕滑，拍照不後退。",
    taskDesc:
      "證嚴法師的《靜思語》中，「荷」字常以「荷花、荷葉」譬喻清淨的修行心境，或以「荷擔」期許眾生勇於承擔責任與使命。請將打亂的 A～H 重新排回原意通順的順序。基本分 1,500，全部正確 2,000 分。",
    questions: {
      type: "ordering",
      items: {
        A: "滾來滾去也毫無損傷。",
        B: "在此污濁的世間，",
        C: "修行的心不只要出污泥而不染，",
        D: "並且要清如露水，",
        E: "談何容易？",
        F: "能圓滿、清淨如荷葉上的露珠，",
        G: "在荷葉中還是很圓滿，",
        H: "但也因為不容易，所以才是「修行」。",
      },
    },
  },
  s5: {
    taskTitle: "沙地工程",
    submitType: "photo",
    safety: "離開前把沙推平還原。",
    taskDesc:
      "只用沙與自然物（落葉、樹枝，不可折活枝）堆一座島：要有山、河、港口的型態，插上隊旗；從上方拍照上傳。",
  },
  s6: {
    taskTitle: "白天的星月",
    submitType: "answer",
    safety: "",
    taskDesc:
      "用指北針與地圖找日落方位，推理夜晚星月升起方向。節奏放慢，這裡也是中途休息＋補水點。",
    questions: {
      type: "quiz",
      questions: [
        { q: "太陽從哪個方位落下？", options: ["東", "南", "西", "北"] },
        { q: "夜晚星月從哪個方位升起？", options: ["東", "南", "西", "北"] },
      ],
    },
  },
  s7: {
    taskTitle: "棲地健檢",
    submitType: "answer+photo",
    safety: "不進入水域。",
    taskDesc:
      "不下水、不撈生物，記錄水色、岸邊植物、昆蟲或鳥類證據、垃圾有無，給池子健康評分並寫理由；再上傳一張含比小愛心手勢的證據照。生態池有 16 種蛙類紀錄，冬天蛙少，改觀察棲地證據。",
    questions: {
      type: "text",
      prompt:
        "觀察表：水色／岸邊植物／昆蟲或鳥類證據／垃圾有無／健康評分與理由",
    },
  },
};
