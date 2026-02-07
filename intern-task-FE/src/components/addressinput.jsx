// import React, { useState } from "react";

// export const AddressInput = ({ value, onChange }) => {
//   const [suggestions, setSuggestions] = useState([]);

//   const handleInput = async (e) => {
//     const query = e.target.value;
//     onChange(query);

//     if (query.length > 2) {
//       const res = await fetch(
//         `https://nominatim.openstreetmap.org/search?format=json&q=${query}`
//       );
//       const data = await res.json();
//       setSuggestions(data);
//     } else {
//       setSuggestions([]);
//     }
//   };

//   return (
//     <div className="relative">
//       <input
//         type="text"
//         value={value}
//         onChange={handleInput}
//         placeholder="Enter your address"
//         className="w-full border border-gray-300 rounded-lg p-2 mt-1 focus:ring focus:ring-blue-200"
//       />
//       {suggestions.length > 0 && (
//         <ul className="absolute z-10 bg-white border border-gray-200 w-full rounded-lg shadow-md max-h-40 overflow-y-auto">
//           {suggestions.map((s) => (
//             <li
//               key={s.place_id}
//               onClick={() => {
//                 onChange(s.display_name);
//                 setSuggestions([]);
//               }}
//               className="p-2 hover:bg-gray-100 cursor-pointer"
//             >
//               {s.display_name}
//             </li>
//           ))}
//         </ul>
//       )}
//     </div>
//   );
// };
