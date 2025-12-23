const elType = document.getElementById("chartType");
const elTitle = document.getElementById("chartTitle");
const elData = document.getElementById("dataInput");
const elHelp = document.getElementById("help");
const elErr = document.getElementById("error");
const elChart = document.getElementById("chart");

document.getElementById("btnBuild").addEventListener("click", buildChart);
document.getElementById("btnDemo").addEventListener("click", fillDemo);
document.getElementById("btnClear").addEventListener("click", () => {
  elData.value = "";
  elTitle.value = "";
  elErr.textContent = "";
  Plotly.purge(elChart);
  updateHelp();
});

elType.addEventListener("change", updateHelp);
updateHelp();
fillDemo(); // чтобы сразу было красиво при первом открытии

function updateHelp(){
  elErr.textContent = "";
  const t = elType.value;

  if (t === "line" || t === "bar") {
    elHelp.innerHTML =
      "<b>Формат для линейной/столбчатой:</b><br>" +
      "каждая строка: <code>подпись, значение</code><br>" +
      "пример:<br><code>Янв, 12<br>Фев, 9<br>Мар, 15</code>";
    if (!elTitle.value) elTitle.value = (t === "line") ? "Линейная диаграмма" : "Столбчатая диаграмма";
  }

  if (t === "hist") {
    elHelp.innerHTML =
      "<b>Формат для гистограммы:</b><br>" +
      "вставь числа (через пробел/запятую/перенос строки).<br>" +
      "пример:<br><code>12 15 10 9 9 13 17 12 12 8</code>";
    if (!elTitle.value) elTitle.value = "Гистограмма";
  }

  if (t === "pie") {
    elHelp.innerHTML =
      "<b>Формат для круговой:</b><br>" +
      "каждая строка: <code>категория, значение</code> (значение &gt; 0)<br>" +
      "пример:<br><code>Еда, 35<br>Учёба, 25<br>Отдых, 40</code>";
    if (!elTitle.value) elTitle.value = "Круговая диаграмма";
  }

  if (t === "treemap") {
    elHelp.innerHTML =
      "<b>Формат для Treemap:</b><br>" +
      "каждая строка: <code>путь/подкатегория, значение</code><br>" +
      "Путь можно писать через <code>/</code> (например <code>Учёба/Книги</code>).<br>" +
      "пример:<br><code>Учёба/Книги, 15<br>Учёба/Курсы, 10<br>Дом/Еда, 25<br>Дом/Транспорт, 12</code>";
    if (!elTitle.value) elTitle.value = "Treemap (диаграмма дерева)";
  }
}

function fillDemo(){
  const t = elType.value;

  if (t === "line") {
    elTitle.value = "Успеваемость по месяцам";
    elData.value = "Сент, 4.1\nОкт, 4.3\nНоя, 4.2\nДек, 4.4\nЯнв, 4.6";
  }
  if (t === "bar") {
    elTitle.value = "Опрос: любимые предметы";
    elData.value = "Математика, 12\nИнформатика, 18\nРусский, 7\nИстория, 9\nБиология, 6";
  }
  if (t === "hist") {
    elTitle.value = "Распределение результатов (баллы)";
    elData.value = "56 61 70 72 72 68 55 49 62 60 61 65 66 72 74 58 59 61 63 64 70";
  }
  if (t === "pie") {
    elTitle.value = "Распределение времени за день (%)";
    elData.value = "Учёба, 35\nСон, 30\nОтдых, 20\nДорога, 10\nДругое, 5";
  }
  if (t === "treemap") {
    elTitle.value = "Расходы по категориям";
    elData.value =
      "Дом/Еда, 25\nДом/Транспорт, 12\nДом/Связь, 6\n" +
      "Учёба/Книги, 10\nУчёба/Курсы, 8\n" +
      "Досуг/Кино, 5\nДосуг/Игры, 7\n" +
      "Здоровье/Спорт, 6";
  }

  updateHelp();
  buildChart();
}

function buildChart(){
  elErr.textContent = "";
  const t = elType.value;
  const title = (elTitle.value || "").trim() || "Диаграмма";
  const raw = (elData.value || "").trim();

  try{
    if (!raw) throw new Error("Введи данные, иначе строить нечего.");

    if (t === "line") {
      const { labels, values } = parseLabelValue(raw);
      plotLine(labels, values, title);
      return;
    }

    if (t === "bar") {
      const { labels, values } = parseLabelValue(raw);
      plotBar(labels, values, title);
      return;
    }

    if (t === "hist") {
      const values = parseNumbers(raw);
      plotHist(values, title);
      return;
    }

    if (t === "pie") {
      const { labels, values } = parseLabelValue(raw);
      if (values.some(v => v <= 0)) throw new Error("Для круговой диаграммы все значения должны быть больше 0.");
      plotPie(labels, values, title);
      return;
    }

    if (t === "treemap") {
      const items = parseTreemap(raw);
      plotTreemap(items, title);
      return;
    }

    throw new Error("Неизвестный тип диаграммы.");
  } catch(err){
    elErr.textContent = err.message || "Ошибка построения.";
    Plotly.purge(elChart);
  }
}

/* -------- Парсинг данных -------- */

function parseLabelValue(raw){
  const lines = raw.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  if (lines.length < 1) throw new Error("Нужно минимум 1 строка данных.");

  const labels = [];
  const values = [];

  for (const line of lines){
    // допускаем "A,10" или "A;10"
    const parts = line.split(/[,;]\s*/);
    if (parts.length < 2) throw new Error(`Строка "${line}" должна быть в формате "подпись, значение".`);
    const label = parts[0].trim();
    const value = toNumber(parts.slice(1).join(".").trim());
    if (!Number.isFinite(value)) throw new Error(`Не удалось прочитать число в строке: "${line}"`);
    labels.push(label || "Без названия");
    values.push(value);
  }

  return { labels, values };
}

function parseNumbers(raw){
  // числа могут быть через пробел / запятую / перенос
  const parts = raw
    .replace(/,/g, " ")
    .split(/\s+/)
    .map(s => s.trim())
    .filter(Boolean);

  if (parts.length < 2) throw new Error("Для гистограммы желательно минимум 2 числа.");

  const nums = parts.map(toNumber);
  if (nums.some(n => !Number.isFinite(n))) throw new Error("В гистограмме должны быть только числа.");
  return nums;
}

function parseTreemap(raw){
  const lines = raw.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  if (lines.length < 1) throw new Error("Нужно минимум 1 строка данных.");

  // Plotly treemap: labels + parents + values.
  // Мы сделаем авто-родителей по пути A/B/C
  const nodes = new Map(); // key -> {label,parent,valueAccum,isLeaf}

  function ensureNode(label, parent){
    const key = label + "||" + parent;
    if (!nodes.has(key)) nodes.set(key, { label, parent, value: 0, isLeaf: false });
    return nodes.get(key);
  }

  for (const line of lines){
    const parts = line.split(/[,;]\s*/);
    if (parts.length < 2) throw new Error(`Строка "${line}" должна быть в формате "путь, значение".`);
    const path = parts[0].trim();
    const value = toNumber(parts.slice(1).join(".").trim());
    if (!Number.isFinite(value) || value <= 0) throw new Error(`Значение должно быть числом > 0: "${line}"`);

    const segs = path.split("/").map(s => s.trim()).filter(Boolean);
    if (segs.length === 0) throw new Error(`Пустой путь в строке: "${line}"`);

    // корень
    let parent = "";
    for (let i=0;i<segs.length;i++){
      const label = segs[i];
      const node = ensureNode(label, parent);
      if (i === segs.length - 1){
        node.isLeaf = true;
        node.value += value; // суммируем, если повторяется
      }
      parent = label;
    }
  }

  // Если есть только листья без явных родителей, Plotly всё равно требует родителей ("" для корня).
  // Собираем массивы, и для не-листьев ставим value = sum(children)
  // Сначала построим список детей
  const byLabelParent = Array.from(nodes.values());
  const childrenMap = new Map(); // parentLabel -> list of child nodes
  for (const n of byLabelParent){
    if (!childrenMap.has(n.parent)) childrenMap.set(n.parent, []);
    childrenMap.get(n.parent).push(n);
  }

  function sumChildren(label){
    const kids = childrenMap.get(label) || [];
    let s = 0;
    for (const k of kids){
      if (k.isLeaf) s += k.value;
      else s += sumChildren(k.label);
    }
    return s;
  }

  for (const n of byLabelParent){
    if (!n.isLeaf){
      n.value = sumChildren(n.label);
    }
  }

  // Уберём узлы с нулём (на всякий случай)
  return byLabelParent.filter(n => n.value > 0);
}

function toNumber(s){
  // поддержим запятую
  const x = String(s).replace(",", ".").trim();
  return Number(x);
}

/* -------- Построение графиков Plotly -------- */

function baseLayout(title){
  return {
    title: { text: title, font: { size: 18 } },
    paper_bgcolor: "rgba(0,0,0,0)",
    plot_bgcolor: "rgba(0,0,0,0)",
    font: { color: "rgba(233,236,245,.95)" },
    margin: { l: 50, r: 20, t: 60, b: 50 },
  };
}

function plotLine(labels, values, title){
  const trace = {
    type: "scatter",
    mode: "lines+markers",
    x: labels,
    y: values,
    hovertemplate: "%{x}<br>Значение: %{y}<extra></extra>"
  };
  Plotly.newPlot(elChart, [trace], baseLayout(title), { responsive: true, displaylogo: false });
}

function plotBar(labels, values, title){
  const trace = {
    type: "bar",
    x: labels,
    y: values,
    hovertemplate: "%{x}<br>Значение: %{y}<extra></extra>"
  };
  Plotly.newPlot(elChart, [trace], baseLayout(title), { responsive: true, displaylogo: false });
}

function plotHist(values, title){
  const trace = {
    type: "histogram",
    x: values,
    nbinsx: Math.min(12, Math.max(5, Math.round(Math.sqrt(values.length)))),
    hovertemplate: "Диапазон: %{x}<br>Частота: %{y}<extra></extra>"
  };
  const layout = baseLayout(title);
  layout.xaxis = { title: "Значения" };
  layout.yaxis = { title: "Частота" };
  Plotly.newPlot(elChart, [trace], layout, { responsive: true, displaylogo: false });
}

function plotPie(labels, values, title){
  const trace = {
    type: "pie",
    labels,
    values,
    textinfo: "label+percent",
    hovertemplate: "%{label}<br>%{value}<br>%{percent}<extra></extra>"
  };
  const layout = baseLayout(title);
  layout.margin = { l: 10, r: 10, t: 60, b: 10 };
  Plotly.newPlot(elChart, [trace], layout, { responsive: true, displaylogo: false });
}

function plotTreemap(items, title){
  // Важно: labels должны быть уникальны в Plotly treemap (поэтому используем ids)
  const ids = items.map((n, i) => `${n.parent}/${n.label}#${i}`);
  const labels = items.map(n => n.label);
  const parents = items.map(n => {
    if (!n.parent) return "";
    // найдём любой id родителя с таким label (первое совпадение)
    const idx = items.findIndex(x => x.label === n.parent);
    return idx >= 0 ? ids[idx] : "";
  });
  const values = items.map(n => n.value);

  const trace = {
    type: "treemap",
    ids,
    labels,
    parents,
    values,
    branchvalues: "total",
    hovertemplate: "%{label}<br>Значение: %{value}<extra></extra>"
  };

  const layout = baseLayout(title);
  layout.margin = { l: 10, r: 10, t: 60, b: 10 };
  Plotly.newPlot(elChart, [trace], layout, { responsive: true, displaylogo: false });
}
