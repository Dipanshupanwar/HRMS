import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from "react-redux";
import { store } from "./store/index.ts"; 
import './index.css'
import App from './App.tsx'
import "bootstrap/dist/css/bootstrap.min.css";



import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap/dist/js/bootstrap.bundle.min.js';
import "./assets/css/my-css.css";
import "./assets/css/login-auth-css.css";
import "./assets/css/topHead-header-css.css";
import "./assets/css/font-awesome.min.css";


createRoot(document.getElementById('root')!).render(
  <StrictMode>
      <Provider store={store}>
      <App />
    </Provider>
  </StrictMode>,
)
