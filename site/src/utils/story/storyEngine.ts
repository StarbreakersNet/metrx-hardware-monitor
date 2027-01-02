import type { Frame } from "@/composables/useAnimation";
import type { Board } from "@/utils/board/createBoard";
import type { Gaze } from "@/utils/chip";
import { approach, clamp, ease, mix } from "@/utils/math";
import { STORY_CARDS } from "@/utils/story/cards";
import { CHAPTERS, LAST_CHAPTER, type View } from "@/utils/story/chapters";
import {
  along,
  alongChapters,
  chapterAt,
  EVENING,
  eveningCurve,
  readEvening,
} from "@/utils/story/evening";
import { PALETTES } from "@/utils/story/palettes";

export interface StoryElements {
  journey: HTMLElement;
  stage: HTMLElement;
  canvas: HTMLCanvasElement;
  veil: HTMLElement;
  nav: HTMLElement;
  toggle: HTMLElement;
  window: HTMLElement;
  leads: SVGSVGElement;
  chapters: HTMLElement[];
  cards: HTMLElement[];
}

export interface StoryOptions {
  /** Écrit une valeur avec son unité, dans la langue de la page */
  format: (value: number, unit: (typeof STORY_CARDS)[number]["unit"]) => string;
  pointer: { x: number; y: number; isActive: (seconds: number) => boolean };
}

interface CardParts {
  card: HTMLElement;
  value: HTMLElement;
  curve: Element;
  lead: SVGGElement;
  line: Element;
  dot: Element;
}

type Point = [x: number, y: number];

const HALF_FIELD_OF_VIEW = (15 * Math.PI) / 180;
const HOT_CHAPTER = 5;
const CALM_CHAPTER = 6;
const WINDOW_COLUMNS = 3;
/** Les largeurs de .story-card */
const CARD_WIDTH = 204;
const COMPACT_CARD_WIDTH = 118;
/** Au-delà, l'image est trop lente : on dessine un peu moins fin */
const SLOW_FRAME_SECONDS = 0.03;
const SLOW_FRAMES = 40;

function partsOf(card: HTMLElement, lead: SVGGElement): CardParts {
  return {
    card,
    value: card.querySelector("b")!,
    curve: card.querySelector("path")!,
    lead,
    line: lead.querySelector("path")!,
    dot: lead.querySelector("rect")!,
  };
}

function show(element: HTMLElement | SVGElement, opacity: number) {
  element.style.opacity = String(opacity);
  element.style.visibility = opacity ? "visible" : "hidden";
}

/** Dessine l'histoire selon le défilement. Écrit dans le DOM sans passer par Vue : tout change à chaque image. */
export class StoryEngine {
  private readonly elements: StoryElements;
  private readonly options: StoryOptions;
  private readonly cards: CardParts[];
  private board?: Board;

  private width = 1;
  private height = 1;
  /** Écran étroit : le sujet en haut, le texte en bas */
  private isNarrow = false;
  /** Petites cartes : écran étroit, ou téléphone couché */
  private isCompact = false;
  private textTops: number[] = [];

  private progress = 0;
  private lid?: number;
  private gaze: Gaze = [0, 0];
  private blink = 0;
  private nextBlink = 3;
  private pixelRatio = 1;
  private slowFrames = 0;

  constructor(elements: StoryElements, options: StoryOptions) {
    this.elements = elements;
    this.options = options;
    const leads = [...elements.leads.querySelectorAll("g")];
    this.cards = elements.cards.map((card, index) => partsOf(card, leads[index]));
    this.resize();
    this.progress = this.readProgress();
  }

  /** L'œil dessiné à plat le reprend quand la 3D n'est pas là. */
  get eye() {
    return { gaze: this.gaze, lid: this.lid ?? 0 };
  }

  setBoard(board: Board) {
    this.board = board;
    this.resize();
  }

  resize() {
    const { stage, leads, chapters } = this.elements;
    this.width = stage.clientWidth;
    this.height = stage.clientHeight;
    this.isNarrow = this.width <= 900 && this.width < this.height * 1.25;
    this.isCompact = this.isNarrow || this.height < 540;
    stage.classList.toggle("story-stage--narrow", this.isNarrow);
    stage.classList.toggle("story-stage--compact", this.isCompact);
    leads.setAttribute("viewBox", `0 0 ${this.width} ${this.height}`);
    this.textTops = chapters.map(chapter => chapter.offsetTop);
    this.setPixelRatio(Math.min(devicePixelRatio || 1, this.isNarrow ? 2 : 1.75));
  }

  draw({ seconds, realSeconds, time }: Frame, isReduced: boolean) {
    this.follow(realSeconds, isReduced);
    const index = chapterAt(this.progress);
    const part = this.progress - index;
    this.drawTexts(index, part);
    this.drawBoard(index, part, { seconds, realSeconds, time });
    this.drawCards(time);
  }

  dispose() {
    this.board?.dispose();
  }

  private readProgress() {
    const { journey } = this.elements;
    const length = Math.max(1, journey.offsetHeight - this.height);
    return clamp(-journey.getBoundingClientRect().top / length) * LAST_CHAPTER;
  }

  private follow(realSeconds: number, isReduced: boolean) {
    const goal = this.readProgress();
    if (isReduced) {
      this.progress = Math.round(goal);
    } else if (!realSeconds || Math.abs(goal - this.progress) < 0.0005) {
      this.progress = goal;
    } else {
      this.progress = mix(this.progress, goal, approach(realSeconds, 7));
    }
  }

  private drawTexts(index: number, part: number) {
    const { stage, veil, nav, toggle, chapters } = this.elements;
    const { progress } = this;

    chapters.forEach((chapter, place) => {
      const distance = progress - place;
      const opacity = clamp((0.3 - Math.abs(distance)) / 0.12);
      show(chapter, opacity);
      chapter.style.transform = `translateY(${(-distance * 90).toFixed(1)}px)`;
      chapter.inert = opacity < 0.5;
    });

    const nearest = part < 0.5 ? index : index + 1;
    const palette = PALETTES[CHAPTERS[nearest].hue];
    for (const name of ["text", "soft", "accent", "ground", "card"] as const) {
      stage.style.setProperty(`--${name}`, palette[name]);
    }
    stage.dataset.hue = CHAPTERS[this.isWavePassed(index, part) ? index + 1 : index].hue;

    veil.style.opacity = String(clamp((0.3 - Math.min(part, 1 - part)) / 0.12));
    veil.style.setProperty("--text-height", `${this.height - this.textTops[nearest]}px`);
    veil.classList.toggle("story-veil--last", progress > LAST_CHAPTER - 0.5);

    const isAway = progress > 0.25;
    show(nav, isAway ? 0 : clamp(1 - progress * 4));
    nav.inert = isAway;
    toggle.classList.toggle("story-toggle--shown", progress > 0.55);
  }

  private wavePart(part: number) {
    return clamp((part - 0.27) / 0.46);
  }

  private isChanging(index: number) {
    return CHAPTERS[index].hue !== CHAPTERS[index + 1].hue;
  }

  private isWavePassed(index: number, part: number) {
    return this.isChanging(index) ? this.wavePart(part) >= 1 : part >= 0.5;
  }

  private waveRadius(index: number, part: number) {
    const wave = this.wavePart(part);
    if (!this.isChanging(index) || !wave) {
      return 0;
    }
    return wave < 1 ? 0.02 + 92 * wave ** 2.2 : 400;
  }

  private viewAt(index: number, part: number): View {
    const ratio = ease((part - 0.08) / 0.84);
    const from = CHAPTERS[index].view;
    const to = CHAPTERS[index + 1].view;
    const view: View = {
      x: mix(from.x, to.x, ratio),
      z: mix(from.z, to.z, ratio),
      tilt: mix(from.tilt, to.tilt, ratio),
      turn: mix(from.turn, to.turn, ratio),
      offsetX: mix(from.offsetX, to.offsetX, ratio),
      offsetY: mix(from.offsetY, to.offsetY, ratio),
      span: mix(from.span, to.span, ratio),
      // Un peu de recul entre deux plans
      distance:
        Math.exp(mix(Math.log(from.distance), Math.log(to.distance), ratio)) *
        (1 + Math.sin(ratio * Math.PI) * 0.1),
    };
    const seenWidth = 2 * view.distance * Math.tan(HALF_FIELD_OF_VIEW) * (this.width / this.height);
    view.distance *= Math.max(1, (view.span * (this.isNarrow ? 1.12 : 1)) / seenWidth);
    if (this.isNarrow) {
      const freeHeight = mix(this.textTops[index], this.textTops[index + 1], ratio);
      view.offsetX = 0;
      view.offsetY = (freeHeight + 60) / 2 / this.height - 0.5;
    }
    return view;
  }

  private drawBoard(index: number, part: number, { seconds, realSeconds, time }: Frame) {
    const { progress } = this;
    const view = this.viewAt(index, part);
    this.moveEye(index, part, view.turn, { seconds, realSeconds, time });
    if (this.board) {
      const began = performance.now();
      this.board.draw(
        {
          from: CHAPTERS[index].hue,
          to: CHAPTERS[index + 1].hue,
          waveCenter: CHAPTERS[index + 1].waveCenter ?? [0, 0],
          waveRadius: this.waveRadius(index, part),
          view,
          lid: Math.max(this.lid ?? 0, Math.sin(this.blink * Math.PI)),
          gaze: this.gaze,
          loads: [
            alongChapters(({ loads }) => loads[0], progress),
            alongChapters(({ loads }) => loads[1], progress),
            alongChapters(({ loads }) => loads[2], progress),
          ],
          memory: readEvening("memory", progress, time) / EVENING.memory.max,
          fanSpeed: along(EVENING.gpuFan.values, progress) / 100,
          hotAir: seconds ? alongChapters(({ hotAir }) => hotAir, progress) : 0,
        },
        seconds
      );
      this.easeLoad(realSeconds, (performance.now() - began) / 1000);
    }
  }

  private moveEye(index: number, part: number, turn: number, frame: Frame) {
    const { progress } = this;
    let gaze: Gaze = [
      alongChapters(chapter => chapter.gaze[0], progress),
      alongChapters(chapter => chapter.gaze[1], progress),
    ];
    let lid = alongChapters(chapter => chapter.lid, progress);
    if (index === 1) {
      // Elle ouvre l'œil dès que le jeu démarre, avant l'arrivée de la vague
      lid = mix(CHAPTERS[1].lid, CHAPTERS[2].lid, ease((part - 0.12) / 0.16));
    }
    if (progress < 0.5 && this.options.pointer.isActive(2.5)) {
      gaze = this.gazeAtPointer(turn);
      lid = 0.2;
    } else if (progress < 0.5 && frame.seconds) {
      gaze = [Math.sin(frame.time * 0.5) * 0.8, 0.4];
    }

    this.nextBlink -= frame.seconds;
    this.blink = Math.max(0, this.blink - frame.seconds * 4.5);
    if (this.nextBlink < 0) {
      this.blink = 1;
      this.nextBlink = 2.6 + Math.random() * 4;
    }
    const ratio = frame.realSeconds ? approach(frame.realSeconds, 7) : 1;
    this.lid = mix(this.lid ?? lid, lid, ratio);
    this.gaze = [mix(this.gaze[0], gaze[0], ratio), mix(this.gaze[1], gaze[1], ratio)];
  }

  private gazeAtPointer(turn: number): Gaze {
    const { pointer } = this.options;
    const [x, y] = this.board?.project(0, 1, 0) ?? [this.width * 0.75, this.height * 0.35];
    const distance = Math.hypot(pointer.x - x, pointer.y - y) || 1;
    const strength = Math.min(1, distance / 260);
    const dx = ((pointer.x - x) / distance) * strength;
    const dy = ((pointer.y - y) / distance) * strength;
    // La caméra tourne autour de la puce : on ramène la direction dans son repère
    const gaze: Gaze = [
      dx * Math.cos(turn) + dy * Math.sin(turn),
      dy * Math.cos(turn) - dx * Math.sin(turn),
    ];
    return gaze.every(Number.isFinite) ? gaze : this.gaze;
  }

  private easeLoad(frameSeconds: number, drawSeconds: number) {
    const isSlow = frameSeconds > SLOW_FRAME_SECONDS || drawSeconds > 0.024;
    this.slowFrames = Math.max(0, this.slowFrames + (isSlow ? 1 : -1));
    if (this.slowFrames > SLOW_FRAMES && this.pixelRatio > 1) {
      this.slowFrames = 0;
      this.setPixelRatio(Math.max(1, this.pixelRatio - 0.35));
    }
  }

  private setPixelRatio(pixelRatio: number) {
    this.pixelRatio = pixelRatio;
    this.board?.resize(this.width, this.height, pixelRatio);
  }

  /** La fenêtre de Metrx, où les cartes finissent par se ranger. */
  private layoutWindow(landing: number, cardHeight: number) {
    const { width, height, isNarrow, isCompact } = this;
    const isLying = isCompact && !isNarrow;
    const gap = isCompact ? 8 : 18;
    const bar = isCompact ? 34 : 46;
    let wanted = 860;
    if (isNarrow) {
      wanted = width - 24;
    } else if (isCompact) {
      wanted = width * 0.52;
    }
    const windowWidth = Math.min(wanted, width - 24);
    const windowHeight = bar + gap * 3 + cardHeight * 2;
    const freeHeight = isLying ? height : this.textTops[LAST_CHAPTER];
    const left = isLying ? width - windowWidth - 76 : (width - windowWidth) / 2;
    const top = Math.max(isNarrow ? 70 : 24, (freeHeight - windowHeight) / 2);

    const element = this.elements.window;
    element.style.opacity = String(ease((this.progress - (LAST_CHAPTER - 0.45)) / 0.3));
    element.style.transform = `translate(${left}px, ${top + (1 - landing) * 40}px)`;
    element.style.width = `${windowWidth}px`;
    element.style.height = `${windowHeight}px`;

    const tileWidth = (windowWidth - gap * (WINDOW_COLUMNS + 1)) / WINDOW_COLUMNS;
    return {
      tileWidth,
      placeOf(place: number): Point {
        return [
          left + gap + (place % WINDOW_COLUMNS) * (tileWidth + gap),
          top + bar + gap + Math.floor(place / WINDOW_COLUMNS) * (cardHeight + gap),
        ];
      },
    };
  }

  private anchorOf(index: number): Point {
    return (
      this.board?.project(...STORY_CARDS[index].anchor) ?? [
        this.width * (0.45 + 0.17 * (index % 3)),
        this.height * 0.3,
      ]
    );
  }

  /** Où flotte une carte près de son composant, sans sortir de l'écran ni couvrir le texte. */
  private floatingPlace(index: number, anchor: Point, cardWidth: number, cardHeight: number) {
    const { width, height, isNarrow, isCompact, progress } = this;
    const { shifts: wideShifts, narrowShifts } = STORY_CARDS[index];
    const shifts = isNarrow ? narrowShifts : wideShifts;
    const isLying = isCompact && !isNarrow;
    const chapter = Math.round(progress);
    if (chapter === LAST_CHAPTER && shifts[CALM_CHAPTER]) {
      const [dx, dy] = shifts[CALM_CHAPTER];
      const place: Point = [
        clamp(anchor[0] + dx, 10, width - cardWidth - 10),
        Math.max(isNarrow ? 68 : 92, anchor[1] + dy),
      ];
      return place;
    }
    const [dx, dy] = shifts[chapter] ?? [0, 0];
    const reach = isLying ? 0.5 : 1;
    const bottom = isLying ? height : this.textTops[chapter];
    const place: Point = [
      clamp(anchor[0] + dx * reach, isLying ? width * 0.46 : 10, width - cardWidth - 10),
      clamp(anchor[1] + dy * reach, isCompact ? 68 : 92, bottom - cardHeight - 14),
    ];
    return place;
  }

  private drawCards(time: number) {
    const { progress, isNarrow, width } = this;
    const landing = ease((progress - (LAST_CHAPTER - 0.72)) / 0.6);
    const chapter = Math.round(progress);
    const cardWidth = this.cards[0].card.offsetWidth;
    const cardHeight = this.cards[0].card.offsetHeight;
    const { tileWidth, placeOf } = this.layoutWindow(landing, cardHeight);
    const taken: Point[] = [];

    this.cards.forEach((parts, index) => {
      const { shifts, place } = STORY_CARDS[index];
      const near = shifts[chapter] ? clamp((0.34 - Math.abs(progress - chapter)) / 0.12) : 0;
      const isStaying = progress > CALM_CHAPTER && CALM_CHAPTER in shifts;
      const opacity = isStaying ? 1 : Math.max(near, landing);
      show(parts.card, opacity);
      show(parts.lead, landing > 0.02 || !this.board ? 0 : opacity);
      if (opacity) {
        const anchor = this.anchorOf(index);
        const [floatingX, y] = this.floatingPlace(index, anchor, cardWidth, cardHeight);
        let x = floatingX;
        if (isNarrow) {
          const neighbor = landing
            ? undefined
            : taken.find(
                ([otherX, otherY]) =>
                  Math.abs(otherX - x) < cardWidth + 6 && Math.abs(otherY - y) < cardHeight + 6
              );
          if (neighbor) {
            x = neighbor[0] + (x >= neighbor[0] ? 1 : -1) * (cardWidth + 6);
          }
          x = clamp(x, 8, width - cardWidth - 8);
          taken.push([x, y]);
        }
        // Celles qui n'étaient pas là au chapitre d'avant apparaissent déjà rangées
        const isAppearing = progress > CALM_CHAPTER && !isStaying;
        const [finalX, finalY] = placeOf(place);
        const moved = isAppearing ? 1 : landing;
        const drawnX = mix(x, finalX, moved).toFixed(1);
        const drawnY = mix(y, finalY, moved).toFixed(1);
        parts.card.style.transform = `translate(${drawnX}px, ${drawnY}px)`;
        const floatingWidth = this.isCompact ? COMPACT_CARD_WIDTH : CARD_WIDTH;
        parts.card.style.width = landing
          ? `${mix(isAppearing ? tileWidth : floatingWidth, tileWidth, landing)}px`
          : "";
        this.drawLead(parts, anchor, [x, y], cardWidth, cardHeight);
        this.drawReading(parts, index, time);
      }
    });
  }

  private drawLead(
    { line, dot }: CardParts,
    [anchorX, anchorY]: Point,
    [x, y]: Point,
    cardWidth: number,
    cardHeight: number
  ) {
    const endX = clamp(anchorX, x + 16, x + cardWidth - 16);
    const endY = anchorY < y ? y : y + cardHeight;
    line.setAttribute(
      "d",
      `M${anchorX.toFixed(1)} ${anchorY.toFixed(1)}L${endX.toFixed(1)} ${endY.toFixed(1)}`
    );
    dot.setAttribute("x", String(anchorX - 4.5));
    dot.setAttribute("y", String(anchorY - 4.5));
  }

  private drawReading({ card, value, curve }: CardParts, index: number, time: number) {
    const { key, unit } = STORY_CARDS[index];
    const { progress } = this;
    const isGpuTemperature = key === "gpuTemperature";
    const isTold = isGpuTemperature && Math.abs(progress - HOT_CHAPTER) < 0.25;
    // Le titre du chapitre dit 83 °C : la carte doit dire pareil
    const reading = isTold
      ? EVENING.gpuTemperature.values[HOT_CHAPTER]
      : readEvening(key, progress, time);
    const words = this.options.format(reading, unit);
    if (value.textContent !== words) {
      value.textContent = words;
    }
    card.classList.toggle("story-card--hot", isGpuTemperature && reading > 80);
    curve.setAttribute("d", eveningCurve(key, progress, time));
  }
}
