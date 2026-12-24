"use client";

import { Component, ReactNode } from "react";

type Props = { children: ReactNode; fallback: ReactNode; onError: () => void };

/** One broken file must not take the rest of the scene with it. */
export default class LoadBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
