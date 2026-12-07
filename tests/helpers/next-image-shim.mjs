// Test-only stand-in for next/image: static HTML needs only a plain <img>.
import { createElement as h } from 'react';

export default function Image(props) {
  return h('img', { src: String(props.src), alt: props.alt });
}
