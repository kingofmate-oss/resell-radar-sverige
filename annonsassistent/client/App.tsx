import { useEffect, useState } from 'react';
import ItemList from './ItemList.tsx';
import NewItem from './NewItem.tsx';

const useHash = () => {
  const [hash, setHash] = useState(location.hash || '#/');
  useEffect(() => {
    const on = () => setHash(location.hash || '#/');
    addEventListener('hashchange', on);
    return () => removeEventListener('hashchange', on);
  }, []);
  return hash;
};

export default function App() {
  const hash = useHash();
  let page = <ItemList />;
  if (hash === '#/ny') page = <NewItem />;
  return (
    <>
      <header className="topbar">
        <a href="#/" className="brand">Annonsassistent</a>
      </header>
      <main className="page">{page}</main>
    </>
  );
}
