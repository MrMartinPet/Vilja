"use strict";

const chapters = [
  {
    id: "forbered",
    title: "Förbered maskinen",
    steps: [
      {
        title: "Skruva fast slangkroken",
        text: "Första gången du använder maskinen tar du loss slangkroken från handtaget. Sätt den i fästet på maskinens sida och skruva fast den.",
        image: "slangkrok",
        alt: "Slangkroken passar i urtaget på maskinens sida."
      },
      {
        title: "Ta loss renvattentanken",
        text: "Greppa tankens handtag och vinkla tanken utåt ungefär 30 grader. Lyft sedan ur den.",
        image: "lossa-rentank",
        alt: "Tanken lutas ut från maskinen innan den lyfts bort."
      },
      {
        title: "Fyll på rent vatten",
        text: "Öppna gummiproppen och fyll renvattentanken. Håll dig under eller vid maxstrecket och tryck fast proppen ordentligt.",
        image: "fyll-rentank",
        alt: "Vatten hälls i öppningen bredvid gummiproppen.",
        note: ["Envis fläck?", "Tillsätt textilrengöringsmedel avsett för textiltvättmaskiner. Följ doseringen på förpackningen. Vatten och medel tillsammans får högst nå maxstrecket."]
      },
      {
        title: "Sätt tanken på plats",
        text: "Haka i tankens nederkant först. Fäll sedan in överdelen mot maskinen tills tanken sitter stadigt.",
        image: "montera-rentank",
        alt: "Tankens nederkant vilar i fästet medan överdelen fälls in."
      },
      {
        title: "Sätt på borsten",
        text: "Skjut fast borsten på slangens handtag. Välj den stora borsten om du ska rengöra en större yta.",
        image: "montera-borste",
        alt: "Borsten skjuts på handtagets anslutning."
      }
    ]
  },
  {
    id: "flackar",
    title: "Ta bort fläckar",
    steps: [
      {
        title: "Starta maskinen",
        text: "När renvattentanken och borsten sitter på plats sätter du i stickproppen. Tryck på strömknappen ovanpå maskinen.",
        image: "starta",
        alt: "Strömknappen sitter på ovansidan bredvid bärhandtaget.",
        note: ["Vill du behandla en envis fläck?", "Förbered renvattentanken med vatten och textilrengöringsmedel avsett för textiltvättmaskiner innan du startar. Följ medlets dosering och håll blandningen under eller vid maxstrecket."]
      },
      {
        title: "Spreja på fläcken",
        text: "Håll borsten över fläcken. Tryck in sprejknappen på undersidan av handtaget så att vatten sprejas på textilen.",
        image: "spreja",
        alt: "Sprejknappen under handtaget ger en vattenstråle vid borsten."
      },
      {
        title: "Borsta fram och tillbaka",
        text: "För borsten fram och tillbaka över det fuktade området för att lossa smutsen.",
        image: "borsta",
        alt: "Borsten förs i båda riktningarna över fläcken."
      },
      {
        title: "Sug upp smutsvattnet",
        text: "Släpp sprejknappen. Pressa borstens sugöppning mot textilen och för den över den våta ytan så att smutsvattnet sugs upp.",
        image: "sug-upp",
        alt: "Sugöppningen sitter precis framför borsten, mot textilens yta.",
        note: ["Om suget plötsligt upphör", "Kontrollera smutsvattentanken. Flottören stoppar suget när tanken är full. Töm tanken innan vattnet når maxstrecket."]
      }
    ]
  },
  {
    id: "efterat",
    title: "Rengör efter användning",
    steps: [
      {
        title: "Stäng av och töm renvattentanken",
        text: "Stäng av maskinen och dra ur stickproppen. Lyft ur renvattentanken, öppna proppen och häll ut vattnet. Sätt tillbaka proppen och den tomma tanken.",
        image: "tom-rentank",
        alt: "Vatten rinner ut genom renvattentankens öppning."
      },
      {
        title: "Spreja ur vattnet som är kvar",
        text: "Sätt i stickproppen och starta maskinen med den tomma tanken på plats. Rikta munstycket mot ett handfat eller kärl och tryck på sprejknappen för att tömma slangen på restvatten.",
        image: "spreja-ur",
        alt: "Maskinen sätts på och sprejknappen trycks in."
      },
      {
        title: "Dra ur kontakten innan du lutar maskinen",
        text: "Stäng av och dra ur stickproppen. Luta därefter maskinen försiktigt så att det sista vattnet kan rinna ut.",
        image: "luta-maskinen",
        alt: "Maskinen lutas så att kvarvarande vatten kan rinna ut."
      },
      {
        title: "Öppna smutsvattentanken",
        text: "Ta loss smutsvattentanken, öppna locket och häll ut smutsvattnet. Lyft ur flottören och luftledningsröret.",
        image: "ta-isar",
        alt: "Locket, flottören och det böjda luftledningsröret tas loss från tanken.",
        note: ["När ska tanken tömmas?", "Rengör tanken efter varje användning för att undvika dålig lukt. Under arbetet ska den tömmas innan vattnet når maxstrecket."]
      },
      {
        title: "Skölj alla delar",
        text: "Skölj tanken, locket, flottören och luftledningsröret i rent vatten.",
        image: "skolj-delar",
        alt: "Tanken sköljs under kranen tillsammans med de löstagbara delarna."
      },
      {
        title: "Sätt tillbaka flottör och rör",
        text: "För ned flottören längs styrskenorna i tanken. Passa in luftledningsrörets höga del mot det högre röret i tanken. Stäng locket ordentligt.",
        image: "satt-ihop",
        alt: "Styrskenorna visar flottörens placering intill rören i tanken."
      },
      {
        title: "Sätt tillbaka tanken och rulla upp slangen",
        text: "Sätt smutsvattentanken på plats. Linda slangen runt maskinens nederdel och fäst den i slangkroken.",
        image: "forvaring",
        alt: "Den färdigmonterade maskinen med slangen lindad runt nederdelen."
      }
    ]
  }
];

const faults = [
  ["Maskinen startar inte", [
    "Stäng av maskinen och kontrollera sladden. Om den är skadad, låt maskinen vara avstängd och kontakta service.",
    "Är sladden hel? Kontrollera att stickproppen sitter ordentligt i uttaget och prova att starta igen."
  ]],
  ["Det kommer lite eller inget vatten", [
    "Stäng av och dra ur stickproppen. Ta loss borsten och skölj sprejöppningen så att eventuell smuts försvinner.",
    "Om problemet kvarstår kan handtaget eller pumpen vara skadad. Kontakta service."
  ]],
  ["Suget är svagt eller saknas", [
    "Kontrollera att maskinen är påslagen.",
    "Stäng av och dra ur stickproppen innan du kontrollerar delarna. Töm och rengör smutsvattentanken om den är full.",
    "Kontrollera att slangen är hel och ligger utan veck.",
    "Rengör skumfiltret vid luftintaget om det är igensatt. Byt det vid behov."
  ]]
];

const specifications = [
  ["Maskintyp", "Bärbar textiltvätt"],
  ["Spänning", "220–240 V växelström"],
  ["Frekvens", "50/60 Hz"],
  ["Märkeffekt", "850 W"],
  ["Maximalt undertryck", "Minst 18 kPa"],
  ["Renvattentank", "1,08 liter"],
  ["Smutsvattentank", "0,80 liter"],
  ["Kapslingsklass", "IPX4"]
];

const overview = document.querySelector("#overview");
const reader = document.querySelector("#reader");

function stepLink(chapter, index) {
  return "#" + chapter.id + "/" + (index + 1);
}

function renderStep(chapter, index) {
  const step = chapter.steps[index];
  const previousChapter = chapters[chapters.indexOf(chapter) - 1];
  const nextChapter = chapters[chapters.indexOf(chapter) + 1];
  const last = index === chapter.steps.length - 1;
  const previous = index > 0 ? stepLink(chapter, index - 1) : previousChapter ? stepLink(previousChapter, previousChapter.steps.length - 1) : "#oversikt";
  const next = !last ? stepLink(chapter, index + 1) : nextChapter ? stepLink(nextChapter, 0) : "#oversikt";
  const nextLabel = !last ? "Nästa steg" : nextChapter ? nextChapter.title : "Klar med guiden";
  const note = step.note ? '<details><summary>' + step.note[0] + '</summary><p>' + step.note[1] + '</p></details>' : "";
  const links = chapter.steps.map((item, i) =>
    '<li><a href="' + stepLink(chapter, i) + '"' + (i === index ? ' aria-current="step"' : '') + '>' + item.title + '</a></li>'
  ).join("");
  return '<div class="reader-head"><h1>' + chapter.title + '</h1><p class="step-count">Steg ' + (index + 1) + ' av ' + chapter.steps.length + '</p></div>' +
    '<progress aria-label="Steg i avsnittet" max="' + chapter.steps.length + '" value="' + (index + 1) + '"></progress>' +
    '<section class="step-card"><div class="step-image"><img src="bilder/' + step.image + '.webp" alt="' + step.alt + '"></div>' +
    '<div class="step-copy"><h2 tabindex="-1" data-focus>' + step.title + '</h2><p>' + step.text + '</p>' + note + '</div></section>' +
    '<nav class="nav" aria-label="Bläddra i bildguiden"><a class="secondary" href="' + previous + '">' + (previous === "#oversikt" ? "Översikt" : "Föregående") + '</a>' +
    '<a class="primary" href="' + next + '">' + nextLabel + '</a></nav>' +
    '<details class="jump"><summary>Välj steg i avsnittet</summary><ol>' + links + '</ol></details>';
}

function renderReference(id) {
  if (id === "felsok") {
    const questions = faults.map(([title, actions]) =>
      '<details class="problem"><summary>' + title + '</summary><ol>' +
      actions.map(action => '<li>' + action + '</li>').join("") + '</ol></details>'
    ).join("");
    return '<div class="reader-head"><h1 tabindex="-1" data-focus>Felsök maskinen</h1></div><div class="reference-list">' + questions +
      '</div><a class="data-link" href="#maskindata">Tekniska data</a>';
  }
  return '<div class="reader-head"><h1 tabindex="-1" data-focus>Tekniska data</h1></div><dl class="specs">' +
    specifications.map(([name, value]) => '<div><dt>' + name + '</dt><dd>' + value + '</dd></div>').join("") +
    '</dl><a class="data-link" href="#felsok">Felsök maskinen</a>';
}

function showRoute(moveFocus) {
  const [id, number] = location.hash.slice(1).split("/");
  const chapter = chapters.find(item => item.id === id);
  const reference = id === "felsok" || id === "maskindata";
  const showOverview = !chapter && !reference;
  overview.hidden = !showOverview;
  reader.hidden = showOverview;
  let focusTarget = document.querySelector("#cover-title");
  if (showOverview) {
    document.title = "Spotmaster · Svensk användarbok";
  } else {
    const index = chapter ? Math.min(Math.max((Number.isSafeInteger(+number) ? +number : 1) - 1, 0), chapter.steps.length - 1) : 0;
    const content = chapter ? renderStep(chapter, index) : renderReference(id);
    reader.innerHTML = '<a class="crumb" href="#oversikt">Till översikten</a>' + content;
    focusTarget = reader.querySelector("[data-focus]");
    document.title = focusTarget.textContent + " · Spotmaster";
  }
  if (moveFocus) {
    focusTarget.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
}

window.addEventListener("hashchange", () => showRoute(true));
showRoute(false);

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("../sw.js").catch(() => {});
  });
}
