import React from 'react';
import { Routes, Route, Link } from 'react-router-dom';
import Home from './pages/Home';
import Checkout from './pages/Checkout';
import Subscriptions from './pages/Subscriptions';

const App: React.FC = () => {
  return (
    <div>
      <nav style={{ padding: '1rem', borderBottom: '1px solid #eee' }}>
        <Link to="/" style={{ marginRight: '1rem' }}>
          Home
        </Link>
        <Link to="/checkout" style={{ marginRight: '1rem' }}>
          Checkout
        </Link>
        <Link to="/subscriptions">Subscriptions</Link>
      </nav>

      <main style={{ padding: '1rem' }}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/subscriptions" element={<Subscriptions />} />
        </Routes>
      </main>
    </div>
  );
};

export default App;
