import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom"; // ← add Navigate
import Layout from "./components/layout";
import Assets from "./components/assets";
import Organizations from "./components/organizations";
import Roles from "./components/roles";
import Main from "./components/main1";
import Users from "./components/users";
import Model from "./components/model";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Main />} />

        <Route path="/app" element={<Layout />}>
          <Route path="roles"         element={<Roles />} />
          <Route path="organizations" element={<Organizations />} />
          <Route path="assets"        element={<Assets />} />
          <Route path="users"         element={<Users />} />
          <Route path="models"        element={<Model />} />
          <Route path="*"             element={<Navigate to="/app/assets" replace />} /> {/* ← add this */}
        </Route>

      </Routes>
    </BrowserRouter>
  );
}

export default App;

// import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
// import Layout from "./components/layout";
// import Assets from "./components/assets";
// import Organizations from "./components/organizations";
// import Roles from "./components/roles";
// import Main from "./components/main1"; // ← this is your LOGIN
// import Users from "./components/users";
// import Model from "./components/model";

// function App() {
//   return (
//     <BrowserRouter>
//       <Routes>

//         {/* ✅ LOGIN → NO LAYOUT */}
//         <Route path="/" element={<Main />} />

//         {/* ✅ APP → WITH LAYOUT */}
//         <Route path="/app" element={<Layout />}>
//           <Route path="roles" element={<Roles />} />
//           <Route path="organizations" element={<Organizations />} />
//           <Route path="assets" element={<Assets />} />
//           <Route path="users" element={<Users />} />
//           <Route path="models" element={<Model />} />
//           <Route path="*" element={<Navigate to="/assets" replace />} />
//         </Route>

//       </Routes>
//     </BrowserRouter>
//   );
// }

// export default App;