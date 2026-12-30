import { element } from "./dom";
import { STYLE } from "./style";

/** A shadow-DOM layer above the page. At most one exists; dispose() removes it and everything it listens to. */
export class Overlay {
  readonly host = document.createElement("quick-explain");
  readonly root: ShadowRoot;
  private readonly abort = new AbortController();

  constructor(
    content: HTMLElement,
    private readonly onClose: () => void,
  ) {
    this.root = this.host.attachShadow({ mode: "closed" });
    this.root.append(element("style", "", STYLE), content);
    document.documentElement.append(this.host);

    const options = { capture: true, signal: this.signal };
    window.addEventListener("pointerdown", (event) => this.owns(event) || this.dispose(), options);
    window.addEventListener(
      "keydown",
      (event) => {
        if (event.key !== "Escape") return;
        event.stopPropagation();
        this.dispose();
      },
      options,
    );
  }

  /** Aborts when the overlay closes. */
  get signal(): AbortSignal {
    return this.abort.signal;
  }

  owns(event: Event): boolean {
    return event.composedPath().includes(this.host);
  }

  dispose(): void {
    if (this.signal.aborted) return;
    this.abort.abort();
    this.host.remove();
    this.onClose();
  }
}
