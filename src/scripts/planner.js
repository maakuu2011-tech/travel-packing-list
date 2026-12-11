const root = document.querySelector("[data-planner]");

if (root) {
  const form = root.querySelector("[data-planner-form]");
  const emptyState = root.querySelector("[data-empty]");
  const resultContent = root.querySelector("[data-result-content]");
  const groupsElement = root.querySelector("[data-groups]");
  const countElement = root.querySelector("[data-result-count]");
  const summaryElement = root.querySelector("[data-trip-summary]");
  const progressLabel = root.querySelector("[data-progress-label]");
  const progressTrack = root.querySelector("[data-progress-track]");
  const progressBar = root.querySelector("[data-progress-bar]");
  const uncheckAllButton = root.querySelector("[data-uncheck-all]");
  const itemSearch = root.querySelector("[data-item-search]");
  const filterEmpty = root.querySelector("[data-filter-empty]");
  const filterEmptyMessage = root.querySelector("[data-filter-empty-message]");
  const statusElement = root.querySelector("[data-status]");
  const customForm = root.querySelector("[data-custom-form]");
  const storageKey = "tabijitaku-list:v1";

  let currentItems = [];
  let checkedIds = new Set();
  let customItems = [];
  let currentFilter = "all";
  let currentConfig = {};

  const validFilters = new Set(["all", "open", "essential", "last-minute"]);

  const categoryOrder = [
    ["documents", "貴重品・手続き"],
    ["clothes", "衣類"],
    ["toiletries", "洗面・身だしなみ"],
    ["devices", "電子機器"],
    ["comfort", "移動・滞在"],
    ["special", "旅の条件に合わせて"],
    ["custom", "自分で追加したもの"],
  ];

  const item = (id, label, category, options = {}) => ({
    id,
    label,
    category,
    essential: false,
    lastMinute: false,
    quantity: "",
    note: "",
    ...options,
  });

  const readConfig = () => {
    const data = new FormData(form);
    return {
      tripType: data.get("tripType") || "domestic",
      destination: data.get("destination") || "standard",
      nights: Number(data.get("nights") || 0),
      season: data.get("season") || "spring",
      transport: data.get("transport") || "flight",
      styles: data.getAll("styles"),
    };
  };

  const getBaseItems = (config) => {
    const days = config.nights + 1;
    const overnight = config.nights > 0;
    const clothesCount = config.nights >= 7 ? "4〜5組（洗濯前提）" : `${days}組`;
    const clothesNote = config.nights >= 7 ? "" : `着て行く1組を含む。バッグに入れる替えは${config.nights}組`;
    const bottomCount = config.nights >= 7 ? "3本前後" : `${Math.max(1, Math.ceil(days / 2))}本`;

    const items = [
      item("wallet", "財布・現金・決済用カード", "documents", {
        essential: true,
        lastMinute: true,
        note: "普段使うものと予備を分けると安心",
      }),
      item("phone", "スマートフォン", "documents", { essential: true, lastMinute: true }),
      item("identity", "身分証明書", "documents", {
        essential: true,
        lastMinute: true,
        note: "運転する場合は免許証も確認",
      }),
      item("booking", "予約情報・乗車券", "documents", {
        essential: true,
        lastMinute: true,
        note: "オフラインでも見られる状態にする",
      }),
      item("weather-transport", "現地の天気・気温・運行情報", "documents", {
        essential: true,
        lastMinute: true,
        note: "出発前日に確認し、服装と移動予定を最終調整",
      }),
      item("home-key", "自宅の鍵", "documents", {
        essential: true,
        lastMinute: true,
        note: "出発時に使うバッグへ入れる",
      }),
      item("medicine", "常備薬・処方薬", "documents", {
        essential: true,
        lastMinute: true,
        note: "必要日数より少し余裕を持たせる",
      }),
      item("charger", "スマートフォン充電器", "devices", {
        essential: true,
        lastMinute: true,
        note: "充電後にコンセントから外し、ケーブルと一緒に手荷物へ",
      }),
      item("power-bank", "モバイルバッテリー", "devices", {
        lastMinute: true,
        note: "充電後の入れ忘れを確認。飛行機では預けず手荷物へ",
      }),
      item("earphones", "イヤホン", "devices"),
      item("handkerchief", "ハンカチ・ティッシュ", "comfort"),
      item("drink", "飲み物", "comfort", {
        note: config.transport === "flight" ? "保安検査後に用意" : "",
      }),
      item("bag", "小さな外出用バッグ", "comfort"),
    ];

    if (overnight) {
      items.push(
        item("tops", "トップス", "clothes", { quantity: clothesCount, note: clothesNote }),
        item("bottoms", "ボトムス", "clothes", { quantity: bottomCount }),
        item("underwear", "下着", "clothes", { quantity: clothesCount, note: clothesNote, essential: true }),
        item("socks", "靴下", "clothes", { quantity: clothesCount, note: clothesNote }),
        item("sleepwear", "寝巻き", "clothes", { quantity: "1組" }),
        item("toothbrush", "歯ブラシ・歯みがき用品", "toiletries"),
        item("skincare", "洗顔・スキンケア用品", "toiletries"),
        item("hair", "ヘアケア用品", "toiletries"),
        item("contact", "眼鏡・コンタクト用品", "toiletries"),
        item("accommodation-amenities", "宿泊先の設備・アメニティ", "comfort", {
          note: "歯ブラシ・寝巻き・タオルなど、持参が必要な物を確認",
        }),
        item("laundry-bag", "使用済み衣類を分ける袋", "comfort"),
      );
    }

    if (config.nights >= 7) {
      items.push(
        item("laundry-plan", "滞在中の洗濯・乾燥の確認", "comfort", {
          note: "衣類は洗濯前提の目安です。洗える日と乾く時間を確認し、下着・靴下は次の洗濯までの分に予備1組を追加。洗濯しない場合は日数分へ調整",
        }),
      );
    }

    if (config.nights >= 2) {
      items.push(
        item("packing-organizer", "衣類用の仕分け袋", "comfort", {
          note: "2日目以降の着替えを分けて取り出しやすくする",
        }),
        item("foldable-bag", "折りたためる予備バッグ", "comfort", {
          note: "帰りに土産が増えた時だけ使う",
        }),
      );
    }

    return items;
  };

  const addConditionalItems = (items, config) => {
    const isInternational = config.tripType === "international";

    if (isInternational) {
      items.push(
        item("passport", "パスポート", "documents", { essential: true, lastMinute: true }),
        item("entry-docs", "入国に必要な書類・登録", "documents", {
          essential: true,
          lastMinute: true,
          note: "渡航先の最新条件を公式情報で確認",
        }),
        item("insurance", "海外旅行保険の情報", "documents"),
        item("passport-copy", "パスポートの控え", "documents"),
        item("esim", "通信手段（eSIM・SIM・Wi-Fi）", "devices", {
          essential: true,
          note: "出発前に開通手順を保存",
        }),
        item("adapter", "変換プラグ", "devices", {
          note: "渡航先のコンセント形状を確認",
        }),
        item("translation", "翻訳・地図アプリのオフライン設定", "devices"),
      );
    }

    if (config.destination === "beach") {
      items.push(
        item("swimwear", "水着", "special", { quantity: "1〜2着" }),
        item("sunscreen", "日焼け止め", "special", { essential: true }),
        item("hat", "帽子", "special"),
        item("sandals", "サンダル", "special"),
        item("waterproof-case", "防水ポーチ", "special"),
      );
    }

    if (["eastAsia", "taiwan"].includes(config.destination)) {
      items.push(
        item("local-payment", "現地で使える決済手段", "special", {
          note: "カードと少額の現金を分けて準備",
        }),
        item("address-note", "宿泊先住所の控え", "special", {
          essential: isInternational,
          note: "現地語表記も保存",
        }),
      );
    }

    if (config.destination === "taiwan") {
      items.push(
        item("taiwan-transit-card", "交通系ICカード（悠遊カードなど）", "special", {
          note: "空港や駅での購入・チャージ方法を確認",
        }),
        item("taiwan-rainwear", "折りたたみ傘・雨具", "special", {
          essential: true,
          note: "短時間の雨でも取り出しやすい場所へ",
        }),
        item("taiwan-light-layer", "冷房対策の薄い羽織", "clothes"),
        item("taiwan-wipes", "ウェットティッシュ・小さなごみ袋", "comfort"),
      );
    }

    if (config.destination === "longHaul") {
      items.push(
        item("neck-pillow", "ネックピロー", "comfort"),
        item("compression-socks", "着圧ソックス", "comfort"),
        item("eye-mask", "アイマスク", "comfort"),
        item("time-zone-medicine", "服薬時間のメモ", "documents"),
      );
    }

    if (config.destination === "cold" || config.season === "winter") {
      items.push(
        item("warm-outer", "防寒アウター", "clothes", { essential: true }),
        item("warm-mid-layer", "脱ぎ着できる中間着", "clothes", {
          quantity: "1枚",
          note: "室内外の温度差に合わせて調整しやすいもの",
        }),
        item("thermal", "保温インナー", "clothes", {
          quantity: config.nights >= 7 ? "次の洗濯までの分＋予備1組" : `${config.nights + 1}組`,
          note: config.nights >= 7
            ? "洗濯できる日と乾く時間を確認。洗濯しない場合は日数分へ調整"
            : config.nights === 0
              ? "着て行く1組。気温に合わせて重ね着する"
              : `着て行く1組を含む。バッグに入れる替えは${config.nights}組`,
        }),
        item("gloves", "手袋・マフラー", "special"),
        item("lip-balm", "リップクリーム・保湿用品", "toiletries"),
      );
    }

    if (config.destination === "cold") {
      items.push(
        item("cold-shoes", "滑りにくく歩きやすい靴", "clothes", {
          essential: true,
          note: "現地の積雪・凍結や雨に合わせ、靴底・防水性・歩きやすさを確認。履いて行く一足でよい",
        }),
      );
    }

    if (config.destination === "cold" || config.season === "rainy") {
      items.push(item("spare-socks", "予備の靴下", "clothes", { quantity: "1組追加" }));
    }

    if (["spring", "autumn"].includes(config.season)) {
      items.push(
        item("light-layer", "薄手の羽織・重ね着用の服", "clothes", {
          essential: true,
          note:
            config.season === "spring"
              ? "朝晩の冷えや、日中との気温差に合わせて脱ぎ着する"
              : "朝晩の冷えと、移動先ごとの気温差に合わせて脱ぎ着する",
        }),
      );
    }

    if (config.season === "summer") {
      items.push(
        item("cooling", "汗拭きシート・冷却用品", "special"),
        item("insect", "虫よけ", "special"),
        item("summer-hat", "日よけ用の帽子", "special"),
      );
    }

    if (config.season === "rainy") {
      items.push(
        item("umbrella", "折りたたみ傘", "special", { essential: true }),
        item("rain-cover", "バッグ用の防水袋", "special"),
      );
    }

    if (config.transport === "flight") {
      items.push(
        item("liquid-bag", "機内持ち込み用の液体袋", "comfort", {
          note: isInternational ? "容量制限を航空会社で確認" : "",
        }),
        item("flight-layer", "機内の冷え対策", "comfort"),
      );
    }

    if (config.transport === "train") {
      items.push(
        item("station-ticket", "乗車用ICカード・切符", "documents", {
          essential: true,
          lastMinute: true,
        }),
        item("compact-snack", "移動中の軽食", "comfort"),
      );
    }

    if (config.transport === "car") {
      items.push(
        item("car-key", "車のキー", "documents", { essential: true, lastMinute: true }),
        item("etc", "ETCカード", "documents"),
        item("car-charger", "車載充電器", "devices"),
        item("driver-glasses", "運転用眼鏡・サングラス", "comfort"),
      );
    }

    if (config.styles.includes("solo")) {
      items.push(
        item("emergency-contacts", "緊急連絡先の控え", "documents", {
          essential: true,
          note: "家族・宿泊先・保険会社などを紙やオフラインでも確認できるようにする",
        }),
        item("itinerary-share", "旅程・宿泊先の共有", "documents", {
          note: "信頼できる人へ帰宅予定まで伝える",
        }),
        item("backup-payment", "予備の決済手段", "documents", {
          note: "現金や予備カードを普段の財布と別に保管",
        }),
      );
    }

    if (config.styles.includes("family")) {
      items.push(
        item("child-id", "子どもの保険証・医療情報", "documents", { essential: true }),
        item("child-clothes", "子どもの着替え", "clothes", {
          quantity: config.nights >= 7 ? "洗濯間隔に合わせて調整" : `${config.nights + 2}組`,
          note: config.nights >= 7 ? "次の洗濯までの着替えに予備を追加。汚れやすさに合わせて多めに" : "予定より1組多め",
        }),
        item("child-medicine", "子ども用の薬・体温計", "special"),
        item("child-hygiene", "年齢に合うおむつ・衛生用品", "special", {
          note: "おしりふきや汚れ物用の袋も移動分は手荷物へ",
        }),
        item("child-snacks", "食べ慣れたおやつ・飲み物", "special"),
        item("child-comfort", "移動中のおもちゃ・絵本", "special"),
        item("stroller", "抱っこひも・ベビーカー", "special"),
      );
    }

    if (config.styles.includes("business")) {
      items.push(
        item("laptop", "仕事用パソコン", "devices", { essential: true }),
        item("laptop-charger", "パソコン用充電器", "devices", { essential: true }),
        item("work-docs", "仕事の資料・入館情報", "documents", { essential: true }),
        item("business-cards", "名刺", "documents"),
        item("work-clothes", "仕事用の服・靴", "clothes"),
      );
    }

    if (config.styles.includes("formal")) {
      items.push(
        item("formal-wear", "式・会食用の服", "clothes", { essential: true }),
        item("formal-shoes", "場に合う靴", "clothes"),
        item("grooming", "身だしなみ用品", "toiletries"),
      );
    }

    if (config.styles.includes("outdoor")) {
      if (config.destination !== "cold") {
        items.push(item("outdoor-shoes", "歩きやすい靴", "special", { essential: true }));
      }
      if (config.destination !== "cold" && config.season !== "winter") {
        items.push(item("outdoor-layer", "脱ぎ着しやすい上着", "clothes"));
      }
      items.push(
        item("outdoor-towel", "タオル", "special"),
        item("outdoor-bag", "ごみ・濡れ物用の袋", "special"),
      );
    }

    if (config.styles.includes("onsen")) {
      items.push(
        item("onsen-pouch", "浴場へ持っていく小さな袋", "special"),
        item("hair-band", "ヘアゴム・ヘアバンド", "toiletries"),
        item("after-bath", "入浴後のスキンケア", "toiletries"),
      );
    }
  };

  const uniqueItems = (items) => {
    const seen = new Set();
    return items.filter((entry) => {
      if (seen.has(entry.id)) return false;
      seen.add(entry.id);
      return true;
    });
  };

  const buildItems = (config) => {
    const items = getBaseItems(config);
    addConditionalItems(items, config);
    customItems.forEach((custom) => {
      items.push(item(custom.id, custom.label, "custom"));
    });
    return uniqueItems(items);
  };

  const configLabels = {
    domestic: "国内",
    international: "海外",
    standard: "都市",
    beach: "海辺・常夏",
    eastAsia: "東アジア",
    taiwan: "台湾",
    longHaul: "長距離",
    cold: "寒冷地",
  };

  const seasonLabels = {
    spring: "春",
    summer: "夏",
    autumn: "秋",
    winter: "冬",
    rainy: "雨の多い時期",
  };

  const transportLabels = {
    flight: "飛行機",
    train: "電車・新幹線",
    car: "車",
  };

  const getTripSummary = (config) => {
    const dayLabel = config.nights === 0 ? "日帰り" : config.nights >= 7 ? "7泊以上" : `${config.nights}泊${config.nights + 1}日`;
    return `${configLabels[config.tripType]}・${configLabels[config.destination]}・${dayLabel}・${seasonLabels[config.season]}・${transportLabels[config.transport]}`;
  };

  const createItemElement = (entry) => {
    const row = document.createElement("div");
    row.className = "packing-item";
    row.dataset.itemId = entry.id;
    row.dataset.essential = String(entry.essential);
    row.dataset.lastMinute = String(entry.lastMinute);
    row.dataset.searchText = `${entry.label} ${entry.note}`.toLowerCase();

    const itemLabel = document.createElement("label");
    itemLabel.className = "packing-item__label";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = checkedIds.has(entry.id);
    checkbox.addEventListener("change", () => {
      if (checkbox.checked) checkedIds.add(entry.id);
      else checkedIds.delete(entry.id);
      updateProgress();
      if (currentFilter === "open") applyFilters();
      schedulePersist();
    });

    const marker = document.createElement("span");
    marker.className = "packing-item__check";

    const copy = document.createElement("span");
    copy.className = "packing-item__copy";

    const line = document.createElement("span");
    line.className = "packing-item__line";

    const name = document.createElement("strong");
    name.textContent = entry.label;
    line.appendChild(name);

    if (entry.quantity) {
      const quantity = document.createElement("span");
      quantity.className = "quantity-badge";
      quantity.textContent = entry.quantity;
      line.appendChild(quantity);
    }

    if (entry.essential) {
      const essential = document.createElement("span");
      essential.className = "essential-badge";
      essential.textContent = "必須";
      line.appendChild(essential);
    }

    copy.appendChild(line);

    if (entry.note) {
      const note = document.createElement("small");
      note.textContent = entry.note;
      copy.appendChild(note);
    }

    itemLabel.append(checkbox, marker, copy);
    row.appendChild(itemLabel);

    if (entry.category === "custom") {
      const deleteButton = document.createElement("button");
      deleteButton.className = "custom-item-delete";
      deleteButton.type = "button";
      deleteButton.textContent = "削除";
      deleteButton.setAttribute("aria-label", `${entry.label}を削除`);
      deleteButton.addEventListener("click", () => {
        customItems = customItems.filter((custom) => custom.id !== entry.id);
        checkedIds.delete(entry.id);
        currentItems = buildItems(currentConfig);
        render();
        persist();
        setStatus(`${entry.label}を削除しました`);
      });
      row.appendChild(deleteButton);
    }

    return row;
  };

  const createGroupElement = (categoryId, heading, entries) => {
    const section = document.createElement("section");
    section.className = "packing-group";
    section.dataset.group = categoryId;

    const header = document.createElement("div");
    header.className = "packing-group__head";

    const title = document.createElement("h4");
    title.textContent = heading;

    const progress = document.createElement("span");
    progress.className = "packing-group__progress";
    progress.dataset.groupProgress = categoryId;

    header.append(title, progress);
    section.appendChild(header);

    const list = document.createElement("div");
    list.className = "packing-list";
    entries.forEach((entry) => list.appendChild(createItemElement(entry)));
    section.appendChild(list);
    return section;
  };

  const render = () => {
    groupsElement.replaceChildren();

    categoryOrder.forEach(([categoryId, heading]) => {
      const entries = currentItems.filter((entry) => entry.category === categoryId);
      if (!entries.length) return;
      groupsElement.appendChild(createGroupElement(categoryId, heading, entries));
    });

    countElement.textContent = `${currentItems.length}点`;
    summaryElement.textContent = getTripSummary(currentConfig);
    emptyState.hidden = true;
    resultContent.hidden = false;
    updateProgress();
    applyFilters();
  };

  const updateProgress = () => {
    const visibleIds = currentItems.map((entry) => entry.id);
    const checkedCount = visibleIds.filter((id) => checkedIds.has(id)).length;
    const total = currentItems.length;
    const percent = total ? Math.round((checkedCount / total) * 100) : 0;
    progressLabel.textContent = `${checkedCount} / ${total}`;
    progressTrack.setAttribute("aria-valuemax", String(total));
    progressTrack.setAttribute("aria-valuenow", String(checkedCount));
    progressTrack.setAttribute("aria-valuetext", `${total}点中${checkedCount}点準備済み`);
    progressBar.style.width = `${percent}%`;
    uncheckAllButton.disabled = checkedCount === 0;

    categoryOrder.forEach(([categoryId, heading]) => {
      const categoryItems = currentItems.filter((entry) => entry.category === categoryId);
      if (!categoryItems.length) return;

      const categoryChecked = categoryItems.filter((entry) => checkedIds.has(entry.id)).length;
      const categoryRemaining = categoryItems.length - categoryChecked;
      const categoryProgress = groupsElement.querySelector(
        `[data-group-progress="${CSS.escape(categoryId)}"]`,
      );
      if (!categoryProgress) return;

      categoryProgress.textContent = categoryRemaining ? `残り${categoryRemaining}点` : "完了";
      categoryProgress.classList.toggle("is-complete", categoryRemaining === 0);
      categoryProgress.setAttribute(
        "aria-label",
        `${heading}は${categoryItems.length}点中${categoryChecked}点準備済み`,
      );
    });
  };

  const applyFilters = () => {
    const query = itemSearch.value.trim().toLowerCase();
    let visibleCount = 0;
    groupsElement.querySelectorAll(".packing-item").forEach((element) => {
      const isChecked = checkedIds.has(element.dataset.itemId);
      const isEssential = element.dataset.essential === "true";
      const isLastMinute = element.dataset.lastMinute === "true";
      const matchesFilter =
        currentFilter === "all" ||
        (currentFilter === "open" && !isChecked) ||
        (currentFilter === "essential" && isEssential) ||
        (currentFilter === "last-minute" && isLastMinute);
      const matchesQuery = !query || element.dataset.searchText.includes(query);
      element.hidden = !(matchesFilter && matchesQuery);
      if (!element.hidden) visibleCount += 1;
    });

    groupsElement.querySelectorAll(".packing-group").forEach((group) => {
      const hasVisibleItems = [...group.querySelectorAll(".packing-item")].some((entry) => !entry.hidden);
      group.hidden = !hasVisibleItems;
    });

    filterEmpty.hidden = visibleCount > 0;
    filterEmptyMessage.textContent = visibleCount > 0
      ? ""
      : currentFilter === "open" && !query
        ? "すべての持ち物が準備できました。出発前にもう一度確認しましょう。"
        : "条件に合う持ち物はありません。検索語や絞り込みを変えて確認してください。";
  };

  const setFilter = (filter) => {
    currentFilter = validFilters.has(filter) ? filter : "all";
    root.querySelectorAll("[data-filter]").forEach((button) => {
      const isActive = button.dataset.filter === currentFilter;
      button.classList.toggle("is-active", isActive);
      button.setAttribute("aria-pressed", String(isActive));
    });
    applyFilters();
  };

  const persist = () => {
    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify({
          config: currentConfig,
          checkedIds: [...checkedIds],
          customItems,
        }),
      );
      // Once saved, reload from this device instead of importing the original snapshot again.
      const url = new URL(window.location.href);
      if (url.searchParams.get("shared") === "1") {
        ["shared", "checked", "custom"].forEach((key) => url.searchParams.delete(key));
        url.searchParams.set("styles", currentConfig.styles.join(","));
        history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`);
      }
    } catch {
      // Private browsing or storage restrictions should not block the planner.
    }
  };

  let persistScheduled = false;
  const schedulePersist = () => {
    if (persistScheduled) return;
    persistScheduled = true;

    requestAnimationFrame(() => {
      window.setTimeout(() => {
        persistScheduled = false;
        persist();
      }, 0);
    });
  };

  const applyConfigToForm = (config) => {
    if (!config) return;

    ["tripType", "destination", "nights", "season", "transport"].forEach((name) => {
      const value = String(config[name] ?? "");
      const input = form.querySelector(`[name="${name}"][value="${CSS.escape(value)}"]`);
      if (input) input.checked = true;
      const select = form.querySelector(`select[name="${name}"]`);
      if (select && [...select.options].some((option) => option.value === value)) {
        select.value = value;
      }
    });

    form.querySelectorAll('[name="styles"]').forEach((checkbox) => {
      checkbox.checked = config.styles?.includes(checkbox.value) || false;
    });
  };

  const readQueryConfig = () => {
    const params = new URLSearchParams(window.location.search);
    const config = {};
    const parameterMap = {
      trip: "tripType",
      destination: "destination",
      nights: "nights",
      season: "season",
      transport: "transport",
    };

    Object.entries(parameterMap).forEach(([parameter, property]) => {
      const value = params.get(parameter);
      if (value) config[property] = value;
    });

    // Shared links describe the sender's styles, including an empty selection.
    if (params.has("styles") || params.get("shared") === "1") {
      config.styles = params.get("styles")?.split(",").filter(Boolean) || [];
    }

    return Object.keys(config).length ? config : null;
  };

  const readQueryFilter = () => {
    const filter = new URLSearchParams(window.location.search).get("filter");
    return validFilters.has(filter) ? filter : "all";
  };

  const readSharedState = () => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("shared") !== "1") return null;

    let sharedCustomItems = [];
    try {
      const parsedItems = JSON.parse(params.get("custom") || "[]");
      if (Array.isArray(parsedItems)) {
        sharedCustomItems = parsedItems
          .filter(
            (entry) =>
              typeof entry?.id === "string" &&
              entry.id.startsWith("custom-") &&
              entry.id.length <= 80 &&
              typeof entry.label === "string" &&
              entry.label.trim().length > 0,
          )
          .slice(0, 100)
          .map((entry) => ({ id: entry.id, label: entry.label.trim().slice(0, 40) }));
      }
    } catch {
      sharedCustomItems = [];
    }

    const sharedCheckedIds = (params.get("checked") || "")
      .split(",")
      .filter((id) => /^[a-z0-9-]{1,80}$/i.test(id))
      .slice(0, 200);

    return {
      customItems: sharedCustomItems,
      checkedIds: sharedCheckedIds,
    };
  };

  const buildShareUrl = () => {
    const url = new URL(window.location.pathname, window.location.origin);
    const params = url.searchParams;
    const sharedCustomItems = customItems.slice(0, 100);
    const currentItemIds = new Set(currentItems.map((entry) => entry.id));
    const sharedCheckedIds = [...checkedIds]
      .filter((id) => currentItemIds.has(id))
      .slice(0, 200);
    params.set("trip", currentConfig.tripType);
    params.set("destination", currentConfig.destination);
    params.set("nights", String(currentConfig.nights));
    params.set("season", currentConfig.season);
    params.set("transport", currentConfig.transport);
    if (currentConfig.styles.length) params.set("styles", currentConfig.styles.join(","));
    if (currentFilter !== "all") params.set("filter", currentFilter);
    params.set("shared", "1");
    if (sharedCustomItems.length) params.set("custom", JSON.stringify(sharedCustomItems));
    if (sharedCheckedIds.length) params.set("checked", sharedCheckedIds.join(","));
    return url.toString();
  };

  const restore = () => {
    let saved = null;
    try {
      saved = JSON.parse(localStorage.getItem(storageKey));
    } catch {
      saved = null;
    }

    const queryConfig = readQueryConfig();
    const isDifferentTrip = queryConfig && saved?.config && Object.entries(queryConfig).some(([key, value]) => {
      const previous = saved.config[key];
      return key === "styles"
        ? [...(previous || [])].sort().join(",") !== [...value].sort().join(",")
        : String(previous) !== String(value);
    });
    const sharedState = readSharedState();
    if (sharedState) {
      checkedIds = new Set(sharedState.checkedIds);
      customItems = sharedState.customItems;
    } else if (!isDifferentTrip) {
      if (saved?.checkedIds) checkedIds = new Set(saved.checkedIds);
      if (saved?.customItems) customItems = saved.customItems;
    }

    const mergedConfig = {
      ...(saved?.config || {}),
      ...(queryConfig || {}),
    };
    applyConfigToForm(mergedConfig);
    setFilter(readQueryFilter());
  };

  const generate = ({ updateUrl = true } = {}) => {
    currentConfig = readConfig();
    currentItems = buildItems(currentConfig);
    render();
    persist();

    if (updateUrl) {
      const params = new URLSearchParams({
        trip: currentConfig.tripType,
        destination: currentConfig.destination,
        nights: String(currentConfig.nights),
        season: currentConfig.season,
        transport: currentConfig.transport,
      });
      if (currentConfig.styles.length) params.set("styles", currentConfig.styles.join(","));
      if (currentFilter !== "all") params.set("filter", currentFilter);
      history.replaceState({}, "", `${window.location.pathname}?${params}`);
    }
  };

  const setStatus = (message) => {
    statusElement.textContent = message;
    window.clearTimeout(setStatus.timeout);
    setStatus.timeout = window.setTimeout(() => {
      statusElement.textContent = "";
    }, 3200);
  };

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    generate();
    root.querySelector("[data-result]")?.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  root.querySelector("[data-reset]")?.addEventListener("click", () => {
    form.reset();
    checkedIds = new Set();
    customItems = [];
    itemSearch.value = "";
    setFilter("all");
    try {
      localStorage.removeItem(storageKey);
    } catch {
      // Ignore storage restrictions.
    }
    generate();
    setStatus("初期状態に戻しました");
  });

  root.querySelectorAll("[data-filter]").forEach((button) => {
    button.addEventListener("click", () => {
      setFilter(button.dataset.filter);
    });
  });

  itemSearch.addEventListener("input", applyFilters);

  root.querySelector("[data-clear-filters]").addEventListener("click", () => {
    itemSearch.value = "";
    setFilter("all");
    itemSearch.focus();
  });

  uncheckAllButton.addEventListener("click", () => {
    checkedIds.clear();
    persist();
    render();
    setStatus("すべて未準備に戻しました");
  });

  customForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const input = customForm.elements.customItem;
    const label = input.value.trim();
    if (!label) return;
    const customItem = {
      id: `custom-${Date.now()}`,
      label,
    };
    customItems.push(customItem);
    input.value = "";
    const entry = item(customItem.id, customItem.label, "custom");
    currentItems.push(entry);

    const customGroup = groupsElement.querySelector('[data-group="custom"]');
    if (customGroup) {
      customGroup.querySelector(".packing-list")?.appendChild(createItemElement(entry));
    } else {
      groupsElement.appendChild(createGroupElement("custom", "自分で追加したもの", [entry]));
    }

    countElement.textContent = `${currentItems.length}点`;
    updateProgress();
    // Newly added items must remain visible even when a filter hides custom items.
    const filtersCleared = itemSearch.value.trim() !== "" ||
      ["essential", "last-minute"].includes(currentFilter);
    itemSearch.value = "";
    setFilter(currentFilter === "open" ? "open" : "all");
    persist();
    input.focus();
    setStatus(filtersCleared
      ? "持ち物を追加しました。追加した項目を表示するため絞り込みを解除しました"
      : "持ち物を追加しました");
  });

  root.querySelector("[data-copy]")?.addEventListener("click", async () => {
    const lines = [`【${getTripSummary(currentConfig)}の持ち物】`];
    categoryOrder.forEach(([categoryId, heading]) => {
      const entries = currentItems.filter((entry) => entry.category === categoryId);
      if (!entries.length) return;
      lines.push("", `■ ${heading}`);
      entries.forEach((entry) => {
        const mark = checkedIds.has(entry.id) ? "✓" : "□";
        const quantity = entry.quantity ? `（${entry.quantity}）` : "";
        lines.push(`${mark} ${entry.label}${quantity}`);
      });
    });

    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setStatus("持ち物リストをコピーしました");
    } catch {
      setStatus("コピーできませんでした");
    }
  });

  root.querySelector("[data-print]")?.addEventListener("click", () => window.print());

  root.querySelector("[data-share]")?.addEventListener("click", async () => {
    const shareUrl = buildShareUrl();
    const shareData = {
      title: "旅じたくリスト",
      text: `${getTripSummary(currentConfig)}の持ち物リスト`,
      url: shareUrl,
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
        return;
      } catch (error) {
        if (error?.name === "AbortError") return;
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setStatus("チェック状況を含む共有用URLをコピーしました");
    } catch {
      setStatus("共有できませんでした");
    }
  });

  restore();
  generate({ updateUrl: false });
}
