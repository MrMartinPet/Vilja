(function () {
  "use strict";

  function shuffle(values) {
    const copy = [...values];
    for (let end = copy.length - 1; end > 0; end--) {
      const pick = Math.floor(Math.random() * (end + 1));
      [copy[end], copy[pick]] = [copy[pick], copy[end]];
    }
    return copy;
  }

  function normalize(value) {
    return String(value ?? "")
      .normalize("NFD")
      .replace(/\p{M}/gu, "")
      .toLocaleLowerCase("sv")
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .trim();
  }

  function sameOrder(left, right) {
    return left.length === right.length && left.every((value, i) => value === right[i]);
  }

  function matches(item, response) {
    if (item.kind === "typed") {
      if (typeof response !== "string") return false;
      const submitted = normalize(response);
      return Boolean(submitted) && item.options.some(option => normalize(option) === submitted);
    }
    if (!Array.isArray(response) || !Array.isArray(item.answer) || !item.answer.length) return false;
    if (item.kind === "multi") {
      const selected = new Set(response);
      return selected.size === response.length && response.length === item.answer.length &&
        item.answer.every(index => selected.has(index));
    }
    if (item.kind === "choice" || item.kind === "order") return sameOrder(response, item.answer);
    return false;
  }

  function isReflection(item) {
    return item.kind === "reflection" || typeof item.model === "string";
  }

  function labelAnswer(item, response) {
    if (item.kind === "typed" || isReflection(item)) {
      return typeof response === "string" && response.trim() ? response.trim() : "Inget svar";
    }
    if (!Array.isArray(response) || !response.length) return "Inget svar";
    const labels = response.map(index => item.options[index]).filter(label => typeof label === "string");
    return labels.length ? labels.join(item.kind === "order" ? " → " : ", ") : "Inget svar";
  }

  function correctText(item) {
    if (isReflection(item)) return item.model || "";
    if (item.kind === "typed") return item.options[item.answer?.[0] ?? 0] || "";
    return labelAnswer(item, item.answer);
  }

  function trueFalseOrder(item) {
    if (item.kind !== "choice" || item.options.length !== 2) return null;
    const labels = item.options.map(normalize);
    const yes = labels.indexOf("sant");
    const no = labels.indexOf("falskt");
    return yes >= 0 && no >= 0 ? [yes, no] : null;
  }

  function optionOrder(item) {
    if (item.kind === "typed" || isReflection(item)) return [];
    const fixed = trueFalseOrder(item);
    if (fixed) return fixed;
    const indices = shuffle(item.options.map((_, i) => i));
    if (item.kind === "order" && indices.length > 1 && sameOrder(indices, item.answer)) {
      [indices[0], indices[1]] = [indices[1], indices[0]];
    }
    return indices;
  }

  // Each pair covers two learning goals in the revision booklet. Multiple questions
  // may meet the same goal, including questions answered by typing rather than tapping.
  const learningGoals = {
    tid: [/tre tiderna|vilka år avses|vilket år slutade/i, /vikingafärd|vikingatågen tog slut/i],
    kyrkan: [/vem ledde den katolska|när.*kyrkan|vilket gemensamt språk|vilket språk|kyrkan i andra länder/i, /kloster\?|prästens ord|bannlystes|missionärer till norden|vad heter området/i],
    olof: [/vem var kung|vad betydde det för kristendomen/i, /mynt/i],
    handel: [/vad hette deras förbund|vad hette handelsförbundet/i, /varor från sverige|spår satte|två svenska städer|viktigast inom hansan/i],
    standen: [/vilka fyra grupper/i, /hörde till frälset|hörde till ofrälset|ett gemensamt namn/i],
    byn: [/vad gjorde stormän|vad kallades det när stormän/i, /varför kunde våldgästning/i],
    lagar: [/birger jarl sägs ha grundat/i, /lagarna på landsbygden|landskapsgräns|händelserna i tidsordning|skulle kvinnofriden/i],
    digerdoden: [/ordet digerdöden|vilken sjukdom var digerdöden/i, /andel som dog|hur stor del|tredjedel/i],
    unionen: [/vilka riken|vad hette unionen/i, /varför ville margareta|blodbad viktigt|förändringarna i rätt tidsordning|sten sture den äldre för/i],
    kallor: [/källor från själva|fynd kan ge|medeltida lag om hemfrid/i, /tornerspel|använder historia|nytt spel/i]
  };

  const alternateIds = {
    start: "tid", kyrka: "kyrkan", hansan: "handel", stand: "standen",
    pest: "digerdoden", union: "unionen"
  };

  function questionType(item) {
    return trueFalseOrder(item) ? "trueFalse" : item.kind;
  }

  function examQuestions(topics, reflections) {
    const typeCounts = new Map();
    const facts = [];
    for (const topic of shuffle(topics)) {
      let pool = topic.items.map((item, index) => ({item, index})).filter(({item}) =>
        (item.scope === undefined || item.scope === "text") && !isReflection(item)
      );
      const goals = learningGoals[topic.id] || learningGoals[alternateIds[topic.id]] || [null, null];
      const usedTypes = new Set();
      for (const goal of goals) {
        if (!pool.length) break;
        const relevant = goal ? pool.filter(({item}) => goal.test(item.q)) : [];
        const candidates = shuffle(relevant.length ? relevant : pool);
        // Prefer a mix across the whole exam and within each topic. Random ordering
        // before the stable sort breaks ties without giving early questions priority.
        function formatWeight({item}) {
          const type = questionType(item);
          return (typeCounts.get(type) || 0) + (usedTypes.has(type) ? 1 : 0);
        }
        candidates.sort((left, right) => formatWeight(left) - formatWeight(right));
        const picked = candidates[0];
        const type = questionType(picked.item);
        typeCounts.set(type, (typeCounts.get(type) || 0) + 1);
        usedTypes.add(type);
        facts.push({topic: topic.id, index: picked.index});
        pool = pool.filter(entry => entry.index !== picked.index);
      }
    }
    const firstExamReflection = Math.ceil(reflections.length / 2);
    const writing = reflections.map((item, i) => ({topic: item.subject, reflection: i}))
      .slice(firstExamReflection);
    return [...shuffle(facts), ...shuffle(writing).slice(0, 2)];
  }

  window.MedeltidMotor = {shuffle, matches, correctText, optionOrder, examQuestions, labelAnswer};
})();
