import "./App.css";
import { Link } from "react-router-dom";

function Home() {
  return (
    <div className="app">
      <nav className="navbar">
        <div className="logo">
          🐾 PawHealth <span>AI</span>
        </div>

        <div className="nav-links">
          <a href="#home">Home</a>
          <a href="#features">Features</a>
          <a href="#about">About</a>
          <Link to="/login" className="login-btn">Login</Link>
        </div>
      </nav>

      <section className="hero" id="home">
        <div className="hero-content">
          <div className="badge">
            🩺 Smart Veterinary Healthcare
          </div>

          <h1>
            Smarter Care for<span> Happier Pets</span>
          </h1>

          <p>
            PawHealth AI helps pet owners monitor their pet's health,
            analyze skin conditions and manage veterinary care.
          </p>

          <div className="hero-buttons">
            <Link to="/signup" className="primary-btn">
              Get Started →
            </Link>

            <a href="#features" className="secondary-btn">
              Explore Features
            </a>
          </div>
        </div>

        <div className="hero-card">
          <div className="pet-circle">🐶</div>

          <h2>Your Pet's Health</h2>

          <p>Everything you need in one place.</p>

          <div className="health-card">
            <span>❤️ Health Status</span>
            <strong>Good</strong>
          </div>

          <div className="health-card">
            <span>💉 Vaccination</span>
            <strong>Up to date</strong>
          </div>

          <div className="health-card">
            <span>📅 Next Checkup</span>
            <strong>Coming Soon</strong>
          </div>
        </div>
      </section>

      <section className="features" id="features">
        <div className="section-title">
          <p>POWERFUL FEATURES</p>
          <h2>Complete Pet Healthcare</h2>
        </div>

        <div className="feature-grid">
          <div className="feature-card">
            <div className="icon">🐕</div>
            <h3>Pet Profiles</h3>
            <p>Manage your pets and their health information.</p>
          </div>

          <div className="feature-card">
            <div className="icon">🤖</div>
            <h3>AI Skin Analysis</h3>
            <p>Upload a skin image for AI-assisted analysis.</p>
          </div>

          <div className="feature-card">
            <div className="icon">🩺</div>
            <h3>Vet Finder</h3>
            <p>Find veterinary services and clinics.</p>
          </div>

          <div className="feature-card">
            <div className="icon">💉</div>
            <h3>Vaccination</h3>
            <p>Track vaccination dates and reminders.</p>
          </div>
        </div>
      </section>
    </div>
  );
}

export default Home;