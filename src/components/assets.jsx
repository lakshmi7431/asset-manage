import { useState, useEffect, useCallback } from "react";
import "../style/assets.css";

const STATUS = ["active", "In repair", "retired"];

const EMPTY_ASSET = {
  model_id: "",
  serial_number: "",
  purchase_date: "",
  warranty_expiry: "",
  current_status:"",
  asset_type:"",
  asset_id:"",
  asset_status:"",
  org_name:"",
};

const handleEditClick = (asset) => {
  setEditForm({
    asset_id: asset.asset_id,
    serial_number: asset.serial_number || "",
    current_status: asset.current_status || "",
    asset_status: asset.asset_status || "",
  });

  setShowEditForm(true);
};

const EMPTY_ASSIGN = {
  asset_id: "",
  user_id: "",
  assignment_date: new Date().toISOString().slice(0, 10),
};

function Assets() {
 
  const [assets, setAssets]             = useState([]);
  const [showList, setShowList]         = useState(false);
  const [loading, setLoading]           = useState(false);


  const [showAddForm, setShowAddForm]   = useState(false);
  const [showAddOptions, setShowAddOptions] = useState(false);
  const [addMode, setAddMode]           = useState("");
  const [addForm, setAddForm]           = useState(EMPTY_ASSET);
  const [addSubmitting, setAddSubmitting] = useState(false);
  const [addError, setAddError]         = useState(null);
  const [bulkFile, setBulkFile]         = useState(null);
  const [bulkSubmitting, setBulkSubmitting] = useState(false);
  const [bulkError, setBulkError]       = useState(null);
  const [bulkResult, setBulkResult]     = useState(null);

 
  const [showAssignForm, setShowAssignForm] = useState(false);
  const [assignForm, setAssignForm]         = useState(EMPTY_ASSIGN);
  const [assignSubmitting, setAssignSubmitting] = useState(false);
  const [assignError, setAssignError]       = useState(null);

  const [showLog, setShowLog]           = useState(false);
  const [log, setLog]                   = useState([]);
  const [logLoading, setLogLoading]     = useState(false);
  const [unassigningAssetId, setUnassigningAssetId] = useState(null);

  const [error, setError]               = useState(null);

  const token = localStorage.getItem("token");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  
  const [showEditForm, setShowEditForm] = useState(false);
  // const [editForm, setEditForm] = useState(EMPTY_ASSET);
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [editError, setEditError] = useState(null);

  // const [showEditForm, setShowEditForm] = useState(false);
  const [editForm, setEditForm] = useState({
  asset_id: "",
  serial_number: "",   // ✅ NEW
  current_status: "",
  asset_status: "",
  asset_type: "",      // ✅ NEW
  org_name: "",        // ✅ NEW
   });
const handleUnassign = async (asset_id) => {
  setUnassigningAssetId(asset_id);
  setError(null);

  try {
    const response = await fetch(`http://127.0.0.1:8000/api/assets/${asset_id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        asset_status: "available",
      }),
    });

    const data = await response.json();
    console.log(data, "unassign response");

    if (!response.ok) throw new Error("Failed to unassign");

    setAssets((prev) =>
      prev.map((asset) =>
        asset.asset_id === asset_id
          ? { ...asset, asset_status: "available" }
          : asset
      )
    );

    setLog((prev) =>
      prev.filter((assetManagement) => assetManagement.asset_id !== asset_id)
    );

    await Promise.all([fetchAssets(), fetchLog()]);
  } catch (err) {
    console.error(err);
    setError("Failed to unassign asset");
  } finally {
    setUnassigningAssetId(null);
  }
};
  // ✅ NEW FUNCTION (ADD THIS)
    const handleEditChange = (e) => {
      const { name, value } = e.target;
      setEditForm((prev) => ({
        ...prev,
        [name]: value,
      }));
    };
  const fetchAssets = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("http://127.0.0.1:8000/api/assets/api/assets",
         {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        
      });
      
      // console.log(token,"at the assets")
      // console.log(Authorization);
      // console.log(response.data);
      // return response;
      if (!response.ok) throw new Error(`Server error: ${response.current_status}`);
      const data = await response.json();
      //console.log(data,"at the get assets")
      // backend returns array directly or wrapped in data
      setAssets(Array.isArray(data) ? data : (data.data ?? []));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token]);
//  console.log(token,"at the asset")
  // fetch on mount
  useEffect(() => { fetchAssets(); }, [fetchAssets]);

  // polling every 10s
  useEffect(() => {
    const interval = setInterval(() => fetchAssets(), 100000000);
    return () => clearInterval(interval);
  }, [fetchAssets]);

  // re-fetch on tab focus
  useEffect(() => {
    const handleFocus = () => fetchAssets();
    window.addEventListener("focus", handleFocus);
    return () => window.removeEventListener("focus", handleFocus);
  }, [fetchAssets]);

  // ── fetch asset log ──
  const fetchLog = useCallback(async () => {
    setLogLoading(true);
    try {
      const response = await fetch("http://127.0.0.1:8000/api/assets/logs", {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
     
        },
        
      });
      
      console.log(token)
      if (!response.ok) throw new Error(`Server error: ${response.status}`); 
      const data = await response.json();
      const allAssets = Array.isArray(data) ? data : (data.data ?? []);
      console.log(allAssets,"at the log of assets")
      setLog(allAssets); 
    } catch (err) {
      setError(err.message);
    } finally {
      setLogLoading(false);
    }
  }, [token]);

  // ── add asset form field change ──
 function handleAddChange(e) {
  const { name, value } = e.target;

  setAddForm((prev) => ({
    ...prev,
    [name]: name === "model_id" ? Number(value) : value
  }));
}

  // ── submit new asset ──
  const handleAddAsset = async () => {
    const { model_id, serial_number, purchase_date, warranty_expiry, current_status,asset_type,org_name } = addForm;
    if (!model_id || !serial_number || !purchase_date ||  !warranty_expiry || !current_status||!asset_type||!org_name) {
      //console.log(model_id, serial_number, purchase_date, asset_id, warranty_expiry, current_status,asset_type);
      //console.log(typeof model_id, typeof serial_number, typeof purchase_date, typeof asset_id, typeof warranty_expiry, typeof current_status);
      setAddError("Please fill in all required fields.");
      
      return;
    }
    setAddSubmitting(true);
    setAddError(null);
    try {
      const payload = {
        ...addForm,
        model_id: parseInt(addForm.model_id, 10),
        // cost: parseFloat(addForm.cost),
      };
      const response = await fetch("http://127.0.0.1:8000/api/assets/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      //console.log(token);
      // console.log(response.data);
      const data = await response.json();
      console.log(data);
      if (!response.ok) throw new Error(`Failed to add: ${response.status}`);
      await fetchAssets();
      setAddForm(EMPTY_ASSET);
      setShowAddForm(false);
    } catch (err) {
      setAddError(err.message);
    } finally {
      setAddSubmitting(false);
    }
    // console.log(response,"at the post api of assets")
  };

  const handleBulkFileChange = (e) => {
    const file = e.target.files?.[0] ?? null;
    setBulkFile(file);
    setBulkError(null);
    setBulkResult(null);
  };

  const handleBulkUpload = async () => {
    if (!bulkFile) {
      setBulkError("Please choose an Excel file.");
      return;
    }

    const formData = new FormData();
    formData.append("file", bulkFile);

    setBulkSubmitting(true);
    setBulkError(null);
    setBulkResult(null);

    try {
      const response = await fetch("http://127.0.0.1:8000/api/assets/bulk-upload", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        const detail = data?.detail;
        const message =
          typeof detail === "string"
            ? detail
            : detail?.message || "Bulk upload failed.";
        throw new Error(message);
      }

      setBulkResult(data);
      setBulkFile(null);
      await fetchAssets();
    } catch (err) {
      setBulkError(err.message || "Bulk upload failed.");
    } finally {
      setBulkSubmitting(false);
    }
  };


  // ── assign form field change ──
  const handleAssignChange = (e) => {
    setAssignForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  // ── submit assignment ──
  const handleAssign = async () => {
    const { asset_id, user_id, assignment_date } = assignForm;
    if (!asset_id || !user_id || !assignment_date) {
      setAssignError("All fields are required.");
      return;
    }
    setAssignSubmitting(true);
    setAssignError(null);
    try {
      const response = await fetch("http://127.0.0.1:8000/api/assets/assign", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(assignForm),
      });
      console.log('before the failed to assign')
      if (!response.ok) throw new Error(`Failed to assign: ${response.current_status}`);
      await fetchAssets();
      console.log('after the fetch Assets')
      setAssignForm(EMPTY_ASSIGN);
      setShowAssignForm(false);
    } catch (err) {
      setAssignError(err.message);
    } finally {
      setAssignSubmitting(false);
    }
  };

  // ── free assets for assign dropdown ──
 // const freeAssets = assets.filter((a) => !a.is_allocated);
  const freeAssets=assets.filter((a)=>a.asset_status!== "assigned");
  // console.log(freeAssets,"at free assets")
  // ── close all panels then open the selected one ──

  const openPanel = (panel) => {
  setShowList(panel === "list");
  setShowAddForm(panel === "add");
  setShowAddOptions(false);
  setAddMode(panel === "add" ? "single" : "");
  setShowAssignForm(panel === "assign");
  setShowLog(panel === "log");
  setShowEditForm(false); // ✅ NEW (reset edit view)

  if (panel === "log") fetchLog();
};

  const toggleAddOptions = () => {
    const nextOpen = !showAddOptions;
    setShowAddOptions(nextOpen);

    if (!nextOpen && showAddForm) {
      setShowAddForm(false);
      setAddMode("");
      setAddError(null);
    }
  };

  const handleAddModeSelect = (mode) => {
    setAddMode(mode);
    setShowAddOptions(false);
    setShowAddForm(true);
    setShowList(false);
    setShowAssignForm(false);
    setShowLog(false);
    setShowEditForm(false);
    setAddError(null);
    setBulkError(null);
    setBulkResult(null);

    if (mode === "single") {
      setAddForm(EMPTY_ASSET);
      setBulkFile(null);
    } else {
      setBulkFile(null);
    }
  };
// after const [error, setError] = useState(null);
const [users, setUsers] = useState([]);

useEffect(() => {
  const fetchUsers = async () => {
    try {
      const response = await fetch("http://127.0.0.1:8000/api/users", {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await response.json();
      setUsers(Array.isArray(data) ? data : (data.data ?? []));
    } catch (err) {
      console.error("Failed to fetch users", err);
    }
  };
  fetchUsers();
}, [token]);
  const filteredAssets = assets.filter((asset) => {
  const search = searchTerm.toLowerCase();

  const matchesSearch =
    asset.serial_number?.toLowerCase().includes(search) ||
    String(asset.model_id).includes(search) ||
    String(asset.asset_id).includes(search) ||
    asset.asset_type?.toLowerCase().includes(search) ||
    asset.organization_name?.toLowerCase().includes(search);

  const matchesStatus =
    // statusFilter === "" || asset.asset_status === statusFilter;
      statusFilter === ""
    ? true
    : statusFilter === "assigned"
    ? asset.asset_status?.toLowerCase() === "assigned"
    : asset.asset_status?.toLowerCase() !== "assigned";
  return matchesSearch && matchesStatus;
});
  return (
    <div className="page assets-page">

      {/* ── page header ── */}
      <div className="page-header">
        <h2 className="page-title">Assets</h2>
        <div className="page-actions">
          <div className="list-assest">
           <button
            className={showList ? "btn-outline active" : "btn-outline"}
            onClick={() => openPanel(showList ? null : "list")}
           >
            List assets
           </button></div>
          <div className="add-asset-menu">
            <button
              className={showAddOptions || showAddForm ? "btn-primary active" : "btn-primary"}
              onClick={toggleAddOptions}
            >
              + Add asset
            </button>

            {showAddOptions && (
              <div className="add-asset-dropdown" >
                <button
                  className="add-asset-option"
                  type="button"
                  onClick={() => handleAddModeSelect("single")}
                >
                  Add single asset
                </button>
                <button
                  className="add-asset-option"
                  type="button"
                  onClick={() => handleAddModeSelect("bulk")}
                >
                  Add bulk asset
                </button>
              </div>
            )}
          </div>
          <button
            className={showAssignForm ? "btn-outline active" : "btn-outline"}
            onClick={() => openPanel(showAssignForm ? null : "assign")}
          >
            Assign asset
          </button>
          <button
            className={showLog ? "btn-outline active" : "btn-outline"}
            onClick={() => openPanel(showLog ? null : "log")}
          >
            Asset log
          </button>
        </div>
      </div>

      {/* ── global error banner ── */}
      {error && <div className="error-banner">Error: {error}</div>}
      {/* <div className="table-controls">

         <input
        type="text"
        placeholder="Search assets..."
        className="search-input"
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
      />
        <select
        className="filter-select"
        value={statusFilter}
        onChange={(e) => setStatusFilter(e.target.value)}
        >
        <option value="">All Status</option>
        <option value="available">Available</option>
        <option value="assigned">Assigned</option>
      </select>
      </div> */}
      {/* ══ LIST ASSETS ══ */}
      {showList && (
        <>
        {/* 🔍 Controls */}
        <div className="table-controls">
          <input
            type="text"
            placeholder="Search assets..."
            className="search-input"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />

          <select
            className="filter-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Status</option>
            <option value="available">Available</option>
            <option value="assigned">Assigned</option>
          </select>
        </div>

        <div className="table-card">
          {loading ? (
            <p className="state-msg">Loading...</p>
          ) : assets.length === 0 ? (
            <p className="state-msg">No assets found.</p>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Serial no.</th>
                  <th>Model ID</th>
                  <th>Asset_id</th>
                  <th>Purchase_date</th>
                  <th>Warranty_date</th>
                  <th>Status</th>
                  <th>Asset_type</th>
                  <th>organization_name</th>
                  <th>Asset_status</th>
                  {/* <th>Actions</th> */}
                </tr>
              </thead>
              <tbody>
                {filteredAssets.map((asset) => (
                  
                  <tr key={asset.id}>
                    <td className="td-mono">{asset.serial_number}</td>
                    <td className="td-muted">{asset.model_id}</td>
                    <td>{asset.asset_id}</td>
                  
                    <td className="td-muted">{asset.purchase_date}</td> 
                    {/* <td>
                      {new Date(asset.purchase_date).toLocaleDateString()}
                    </td> */}
                    <td className="td-muted">{asset.warranty_expiry}</td>
                    {/* <td className="td-muted">{asset.current_status}</td> */}
                    <td>
                      <span className={`status-badge ${asset.current_status}`}>
                          {asset.current_status}
                      </span>
                    </td>
                    {/* <span
                           className={`status-badge ${
                             asset.asset_status === "assigned" ? "assigned" : ""
                             }`}
>
                         {asset.current_status}
                    </span> */}
                    <td className="td-muted">{asset.asset_type}</td>
                    <td className="td-muted">{asset.organization_name}</td>
                    {/* <td className="td-muted">{asset.asset_status}</td> */}
                    <td className="td-muted">
                    <span
                       className={`status-badge1 ${
                       asset.asset_status === "assigned"
                         ? "assigned"
                          : asset.asset_status === "available"
                          ? "available"
                          : ""
                            }`}
                    >
                      {asset.asset_status}
                    </span>
                    
                    </td>
                    {/* <td>
                        <button className="btn-ghost">View</button>
                        <button className="btn-ghost">Edit</button>
                    </td> */}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        </>
      )}

      {/* ══ ADD ASSET FORM ══ */}
      {showAddForm && (
        <div className="form-card">
          {addMode === "single" ? (
            <>
              <p className="form-title">Add new asset</p>
              {addError && <div className="error-banner">{addError}</div>}

              <div className="form-row-2">
                <div className="form-field">
                  <label className="form-label">Model ID <span className="required">*</span></label>
                  <input
                    className="form-input"
                    type="number"
                    name="model_id"
                    placeholder="e.g. 5"
                    value={addForm.model_id}
                    onChange={handleAddChange}
                  />
                </div>
                <div className="form-field">
                  <label className="form-label">Serial number <span className="required">*</span></label>
                  <input
                    className="form-input"
                    type="text"
                    name="serial_number"
                    placeholder="21k1a07"
                    value={addForm.serial_number}
                    onChange={handleAddChange}
                  />
                </div>
              </div>

              <div className="form-row-2">
                <div className="form-field">
                  <label className="form-label">Purchase date <span className="required">*</span></label>
                  <input
                    className="form-input"
                    type="date"
                    name="purchase_date"
                    value={addForm.purchase_date}
                    onChange={handleAddChange}
                  />
                </div>
                <div className="form-field">
                  <label className="form-label">Warranty expiry</label>
                  <input
                    className="form-input"
                    type="date"
                    name="warranty_expiry"
                    value={addForm.warranty_expiry}
                    onChange={handleAddChange}
                  />
                </div>
              </div>

              <div className="form-row-2">
                <div className="form-field">
                  <label className="form-label">Status <span className="required">*</span></label>
                  <select
                    className="form-input form-select"
                    name="current_status"
                    value={addForm.current_status}
                    onChange={handleAddChange}
                  >
                    <option value="" disabled>Select status</option>
                    {STATUS.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-field">
                <label className="form-label">Asset_id <span className="required">*</span></label>
                <input
                  className="form-input"
                  type="number"
                  name="asset_id"
                  placeholder="e.g.7"
                  value={addForm.asset_id}
                  onChange={handleAddChange}
                />
              </div>
              <div className="form-field">
                <label className="form-label">Asset_type<span className="required">*</span></label>
                <input
                  className="form-input"
                  type="text"
                  name="asset_type"
                  placeholder="e.g. Laptop"
                  value={addForm.asset_type}
                  onChange={handleAddChange}
                />
              </div>
              <div className="form-field">
                <label className="form-label">ORGANIZATION_NAME <span className="required">*</span></label>
                <input
                  className="form-input"
                  type="text"
                  name="org_name"
                  placeholder="e.g.maa"
                  value={addForm.org_name}
                  onChange={handleAddChange}
                />
              </div>
              <div className="form-actions">
                <button
                  className="btn-primary"
                  onClick={handleAddAsset}
                  disabled={addSubmitting}
                >
                  {addSubmitting ? "Saving..." : "Save asset"}
                </button>
                <button
                  className="btn-ghost"
                  onClick={() => {
                    setShowAddForm(false);
                    setAddMode("");
                    setAddForm(EMPTY_ASSET);
                    setAddError(null);
                  }}
                  disabled={addSubmitting}
                >
                  Cancel
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="form-title">Add bulk asset</p>
              {bulkError && <div className="error-banner">{bulkError}</div>}
              {bulkResult && (
                <div className="info-banner">
                  {bulkResult.message} Inserted: {bulkResult.inserted}, Failed: {bulkResult.failed}
                </div>
              )}

              <div className="form-field">
                <label className="form-label">Excel file <span className="required">*</span></label>
                <input
                  className="form-input"
                  type="file"
                  accept=".xlsx,.xls"
                  onChange={handleBulkFileChange}
                />
              </div>

              <div className="bulk-upload-note">
                Accepted files: `.xlsx` and `.xls`
              </div>

              {bulkResult?.required_columns?.length > 0 && (
                <div className="bulk-upload-meta">
                  Required columns: {bulkResult.required_columns.join(", ")}
                </div>
              )}

              {bulkResult?.errors?.length > 0 && (
                <div className="bulk-upload-errors">
                  {bulkResult.errors.map((item, index) => (
                    <div className="bulk-upload-error-item" key={`${item.row}-${index}`}>
                      Row {item.row}: {item.error}
                      {item.serial_number ? ` (${item.serial_number})` : ""}
                    </div>
                  ))}
                </div>
              )}

              <div className="form-actions">
                <button
                  className="btn-primary"
                  onClick={handleBulkUpload}
                  disabled={bulkSubmitting}
                >
                  {bulkSubmitting ? "Uploading..." : "Upload file"}
                </button>
                <button
                  className="btn-ghost"
                  onClick={() => {
                    setShowAddForm(false);
                    setAddMode("");
                    setBulkFile(null);
                    setBulkError(null);
                    setBulkResult(null);
                  }}
                  disabled={bulkSubmitting}
                >
                  Close
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {/* ══ ASSIGN ASSET FORM ══ */}
      {showAssignForm && (
        <div className="form-card">
          <p className="form-title">Assign asset to user</p>
          {assignError && <div className="error-banner">{assignError}</div>}

          {freeAssets.length === 0 && !loading && (
            <div className="info-banner">No free assets available to assign.</div>
          )}

          <div className="form-field">
            <label className="form-label">Asset <span className="required">*</span></label>
            <select
              className="form-input form-select"
              name="asset_id"
              value={assignForm.asset_id}
              onChange={handleAssignChange}
            > 
              <option value="" disabled>Select a free asset</option>
              {freeAssets.map((a) => (
                <option key={a.asset_id} value={a.asset_id}>
                  {/* {a.serial_number} */}
                  {a.asset_type}{a.serial_number && ` (${a.serial_number})`}
                </option>
              ))}
           </select>
          </div>

          <div className="form-field">
             <label className="form-label">User <span className="required">*</span></label>
              <select
                    className="form-input form-select"
                    name="user_id"
                    value={assignForm.user_id}
                    onChange={handleAssignChange}
              >
             <option value="" disabled>Select a user</option>
                  {users.map((u) => (
             <option key={u.id} value={u.id}>
                {u.first_name} {u.last_name}
             </option>
              ))}
             </select>
          </div>

          <div className="form-field">
            <label className="form-label">Assignment date <span className="required">*</span></label>
            <input
              className="form-input"
              type="date"
              name="assignment_date"
              value={assignForm.assignment_date}
              onChange={handleAssignChange}
            />
          </div>

          <div className="form-actions">
            <button
              className="btn-primary"
              onClick={handleAssign}
              disabled={assignSubmitting || freeAssets.length === 0}
            >
              {assignSubmitting ? "Assigning..." : "Assign"}
            </button>
            <button
              className="btn-ghost"
              onClick={() => { setShowAssignForm(false); setAssignForm(EMPTY_ASSIGN); setAssignError(null); }}
              disabled={assignSubmitting}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* ══ ASSET LOG ══ */}
      {showLog && (
        <div><p className="log-note">Showing  assigned assets only.</p>
         <div className="table-wrap">
           {logLoading ? (
            <p className="state-msg">Loading log...</p>
          ) : log.length === 0 ? (
            <p className="state-msg">No matching assets found.</p>
          ) : (
            <table className="data-table">
              <thead>  
                <tr>
                  <th>Asset ID</th>
                  <th>User name</th>
                  <th>Asset type</th>
                  <th>brand</th>
                  <th>Assigned Date</th>
                  <th>Action</th>
                  {/* <th>Return Date</th> */}
                  
                </tr>
              </thead>
              <tbody>
                {log.map((asset_management) => (
                  <tr key={asset_management.asset_id}>
                    <td className="td-mono">{asset_management.asset_id}</td>
                    <td className="td-mono">{asset_management.user_name}</td>
                    <td className="td-mono">{asset_management.asset_type}</td>
                    <td className="td-muted">{asset_management.brand}</td>
                    <td className="td-muted">{asset_management.action_date}</td>
                    {/* <td>{asset_management.return_date}</td> */}
                   <td>
                    {asset_management.asset_status?.toLowerCase() === "assigned" && (
                      <button
                        className="btn-danger"
                        onClick={() => handleUnassign(asset_management.asset_id)}
                        disabled={unassigningAssetId === asset_management.asset_id}
                      >
                        {unassigningAssetId === asset_management.asset_id ? "Unassigning..." : "Unassign"}
                      </button>
                    )}
                  </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        </div>
      )}
      {showEditForm && (
          <div className="form-card">
            <p className="form-title">Edit Asset</p>

            <div className="form-field">
              <label>Status</label>
              <select
                name="current_status"
                value={editForm.current_status}
                onChange={handleEditChange}
              >
                <option value="">Select</option>
                <option value="active">Active</option>
                <option value="In repair">In repair</option>
                <option value="retired">Retired</option>
              </select>
            </div>

            <div className="form-field">
              <label>Asset Status</label>
              <select
                name="asset_status"
                value={editForm.asset_status}
                onChange={handleEditChange}
              >
                <option value="available">Available</option>
                <option value="assigned">Assigned</option>
              </select>
            </div>

            <div className="form-actions">
              <button className="btn-primary" onClick={handleUpdateAsset}>
                Update
              </button>

              <button
                className="btn-ghost"
                onClick={() => setShowEditForm(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      
    </div>
  );
}

export default Assets;
