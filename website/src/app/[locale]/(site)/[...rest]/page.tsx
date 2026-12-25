import { notFound } from 'next/navigation';

/** Anything not on the line lands on our own page, in the visitor's language. */
export default function Rest(): never { notFound(); }
