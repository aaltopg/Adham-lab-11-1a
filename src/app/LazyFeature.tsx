import { Component, Suspense, type ReactNode } from "react";

export default class LazyFeature extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (this.state.failed) return <section className="story-card" dir="rtl" role="alert">
      <h2>تعذر تحميل الجزء</h2>
      <p>تقدمك محفوظ على هذا الجهاز. أعد تحميل اللعبة للمحاولة مرة أخرى.</p>
      <button type="button" className="story-action" onClick={() => window.location.reload()}>إعادة تحميل اللعبة</button>
    </section>;
    return <Suspense fallback={<section className="story-card" dir="rtl" role="status" aria-live="polite" aria-busy="true">
      <span className="eyebrow">ADHAM LAB 11</span><h2>بنجهز المغامرة…</h2><p>ثواني ونبدأ.</p>
    </section>}>
      {this.props.children}
    </Suspense>;
  }
}
