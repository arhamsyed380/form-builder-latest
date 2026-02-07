import React from 'react'
import { Link } from "react-router-dom";

export default function Navbar() {
  return (
   <nav className="sticky top-0 w-full bg-white shadow-md z-50">
      <div className="max-w-6xl mx-auto flex justify-between items-center py-4 px-6">
        <div className="text-xl font-bold text-gray-800">Hehe DynamicForm App</div>
        <div className="flex space-x-6">
          <Link
            to="/"
            className="text-gray-700 hover:text-blue-500 font-medium"
          >
            Home
          </Link>
          <Link
            to="/form-builder"
            className="text-gray-700 hover:text-blue-500 font-medium"
          >
            Form Builder
          </Link>
          <Link
            to="/Alldocs"
            className="text-gray-700 hover:text-blue-500 font-medium"
          >
            AllDocs
          </Link>
        </div>
      </div>
    </nav>
  );
}
