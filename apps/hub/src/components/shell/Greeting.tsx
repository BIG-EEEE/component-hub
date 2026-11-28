'use client';
import { useEffect, useState } from 'react';

/** Time-of-day greeting for whoever is visiting. It starts neutral on the server and settles to their local time after mount. */
export function Greeting() {
  const [hello, setHello] = useState('Welcome');
  useEffect(() => {
    const h = new Date().getHours();
    setHello(h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening');
  }, []);
  return <>{hello}</>;
}
