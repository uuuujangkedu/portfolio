import "./App.css";
import MainContainer from "./components/MainContainer";
import { LoadingProvider } from "./context/LoadingProvider";

const App = () => (
  <LoadingProvider>
    <MainContainer />
  </LoadingProvider>
);

export default App;
