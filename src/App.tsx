import { useState, type FormEvent } from "react";
import "./App.css";
import { AuthGate } from "./AuthGate";

function App() {
  return (
    <AuthGate>
      {(user, signOut) => (
        <>
          <div className="user-bar">
            <span>{user.email}</span>
            <button type="button" className="link-button" onClick={signOut}>
              Sign out
            </button>
          </div>
          <RecipeGenerator />
        </>
      )}
    </AuthGate>
  );
}

function RecipeGenerator() {
  const [result, setResult] = useState<string>("");
  const [loading, setLoading] = useState(false);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    try {
      const formData = new FormData(event.currentTarget);
      const response = await fetch("/api/recipe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ingredients: formData.get("ingredients")?.toString() || "" }),
      });
      const data = (await response.json().catch(() => ({}))) as { body?: string; error?: string };
      setResult(data.body || data.error || "No data returned");
    } catch {
      setResult("Can't reach the server. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-container">
      <div className="header-container">
        <h1 className="main-header">
          Meet Your Personal
          <br />
          <span className="highlight">Recipe AI</span>
        </h1>
        <p className="description">
          Simply type a few ingredients using the format ingredient1,
          ingredient2, etc., and Recipe AI will generate an all-new recipe on
          demand...
        </p>
      </div>
      <form onSubmit={onSubmit} className="form-container">
        <div className="search-container">
          <input
            type="text"
            className="wide-input"
            id="ingredients"
            name="ingredients"
            placeholder="Ingredient1, Ingredient2, Ingredient3,...etc"
          />
          <button type="submit" className="search-button">
            Generate
          </button>
        </div>
      </form>
      <div className="result-container">
        {loading ? (
          <div className="loader-container">
            <p>Loading...</p>
            <div className="spinner" aria-hidden="true" />
            <div className="placeholder" />
            <div className="placeholder" />
            <div className="placeholder" />
          </div>
        ) : (
          result && <p className="result">{result}</p>
        )}
      </div>
    </div>
  );
}

export default App;