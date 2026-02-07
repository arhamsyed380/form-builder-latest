import { createBrowserRouter, RouterProvider, Outlet } from "react-router-dom";
import Navbar from "./navbar.jsx";
import Home from "./home.jsx";
import App from "./App.jsx";
import Alldocs from "./alldocs.jsx";
import ViewForm from "./components/ViewForm.jsx"

function Layout() {
  return (
    <>
      <Navbar />
      <Outlet />
    </>
  );
}

const router = createBrowserRouter([
  {
    path: "/",
    element: <Layout />,
    children: [
      { index: true, element: <Home /> },
      { path: "form-builder", element: <App /> },
      { path: "alldocs", element: <Alldocs /> },
      {path : "/update/:id" , element :<App />},
      {path : "/view-form/:id" , element: <ViewForm />},
    ],
  },
]);

export default function Mainpage() {
  return <RouterProvider router={router} />;
}
