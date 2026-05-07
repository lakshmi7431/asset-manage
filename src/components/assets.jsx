import { useState, useEffect, useCallback } from "react";
import "../style/assets.css";
import StatsBar from "../components/StatsBar";
import AssetHistory from "../components/AssetHistory";

const STATUS = ["active", "In repair", "retired"];

const EMPTY_ASSET = {
  model_id: "",
  serial_number: "",
  purchase_date: "",
  warranty_expiry: "",
  current_status: "",
  asset_type: "",
  asset_id: "",
  asset_status: "",
  org_name: "",
};

const EMPTY_ASSIGN = {
  asset_id: "",
  user_id: "",
  assignment_date: new Date().toISOString().slice(0, 10),
};

function Assets() {
  const [assets, setAssets] = useState([]);
  const [showList, setShowList] = useState(false);
  const [loading, setLoading] = useState(false);

  const [showAddForm, setShowAddForm] = useState(false);
  const [showAddOptions, setShowAddOptions] = useState(false);
  const [addMode, setAddMode] = useState("");
  const [addForm, setAddForm] = useState(EMPTY_ASSET);
  const [addSubmitting, setAddSubmitting] = useState(false);
  const [addError, setAddError] = useState(null);
  const [bulkFile, setBulkFile] = useState(null);
  const [bulkSubmitting, setBulkSubmitting] = useState(false);
  const [bulkError, setBulkError] = useState(null);
  const [bulkResult, setBulkResult] = useState(null);

  const [showAssignForm, setShowAssignForm] = useState(false);
  const [assignForm, setAssignForm] = useState(EMPTY_ASSIGN);
  const [assignSubmitting, setAssignSubmitting] = useState(false);
  const [assignError, setAssignError] = useState(null);

  const [showLog, setShowLog] = useState(false);
  const [log, setLog] = useState([]);
  const [logLoading, setLogLoading] = useState(false);
  const [unassigningAssetId, setUnassigningAssetId] = useState(null);

  const [error, setError] = useState(null);

  const token = sessionStorage.getItem("token");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  // ── Repair complete modal state (In repair → active) ──
  const [showRepairModal, setShowRepairModal] = useState(false);
  const [repairAsset, setRepairAsset] = useState(null);
  const [repairNotes, setRepairNotes] = useState("");
  const [repairStartDate, setRepairStartDate] = useState("");
  const [repairSubmitting, setRepairSubmitting] = useState(false);
  const [repairError, setRepairError] = useState(null);

  // ── Send to repair modal state (active → In repair) ──
  const [showSendRepairModal, setShowSendRepairModal] = useState(false);
  const [sendRepairAsset, setSendRepairAsset] = useState(null);
  const [sendRepairNotes, setSendRepairNotes] = useState("");
  const [sendRepairSubmitting, setSendRepairSubmitting] = useState(false);
  const [sendRepairError, setSendRepairError] = useState(null);

  const [showEditForm, setShowEditForm] = useState(false);
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [editError, setEditError] = useState(null);
  const [editForm, setEditForm] = useState({
    asset_id: "",
    serial_number: "",
    current_status: "",
    asset_status: "",
    asset_type: "",
    org_name: "",
  });

  // ── History modal state ──
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [selectedAssetForHistory, setSelectedAssetForHistory] = useState(null);

  const handleViewHistory = (assetId) => {
    if (!assetId) {
      alert("Cannot view history: Asset ID not found");
      return;
    }
    setSelectedAssetForHistory(assetId);
    setShowHistoryModal(true);
  };

  // ── Open "Mark Active" modal (In repair → active) ──
  const handleMarkAsActive = (asset) => {
    setRepairAsset(asset);
    setRepairNotes("");
    setRepairStartDate("");
    setRepairError(null);
    setShowRepairModal(true);
  };

  // ── Submit mark active ──
  const handleRepairComplete = async () => {
    if (!repairNotes.trim()) {
      setRepairError("Please add a comment describing the repair.");
      return;
    }
    setRepairSubmitting(true);
    setRepairError(null);
    try {
      const response = await fetch(
        `http://127.0.0.1:8000/api/assets/${repairAsset.asset_id}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            notes: repairNotes,
            repair_start_date: repairStartDate || null,
          }),
        }
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Failed to update status");
      await fetchAssets();
      setShowRepairModal(false);
      setRepairAsset(null);
      //alert("Asset marked as Active. Repair record saved to history.");
    } catch (err) {
      setRepairError(err.message);
    } finally {
      setRepairSubmitting(false);
    }
  };

  // ── Open "Send to Repair" modal (active → In repair) ──
  const handleSendToRepair = (asset) => {
    setSendRepairAsset(asset);
    setSendRepairNotes("");
    setSendRepairError(null);
    setShowSendRepairModal(true);
  };

  // ── Submit send to repair ──
const handleSendRepairSubmit = async () => {
  if (!sendRepairNotes.trim()) {
    setSendRepairError("Please provide a reason for sending to repair.");
    return;
  }
  setSendRepairSubmitting(true);
  setSendRepairError(null);
  try {
    const response = await fetch(
      `http://127.0.0.1:8000/api/assets/${sendRepairAsset.asset_id}/repair`, // ✅ new endpoint
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          notes: sendRepairNotes,  // ✅ saves reason to history
        }),
      }
    );
    const data = await response.json();
    if (!response.ok) throw new Error(data.detail || "Failed to send to repair");
    await fetchAssets();
    setShowSendRepairModal(false);
    setSendRepairAsset(null);
    //alert("Asset sent to repair successfully. Reason saved to history.");
  } catch (err) {
    setSendRepairError(err.message);
  } finally {
    setSendRepairSubmitting(false);
  }
};
  const handleUnassign = async (asset_id, user_name) => {
    setUnassigningAssetId(asset_id);
    setError(null);

    if (!user_name) {
      setError("Error: User name is missing. Cannot unassign without user info.");
      setUnassigningAssetId(null);
      return;
    }

    const userRecord = users.find(u =>
      `${u.first_name} ${u.last_name}`.trim().toLowerCase() === String(user_name).trim().toLowerCase()
    );

    if (!userRecord || !userRecord.id) {
      setError(`Error: Could not find user ID for "${user_name}". Please check the user exists in the system.`);
      setUnassigningAssetId(null);
      return;
    }

    const user_id = userRecord.id;
    const assetIdNum = Number(asset_id);
    if (isNaN(assetIdNum)) {
      setError("Error: Invalid asset ID format");
      setUnassigningAssetId(null);
      return;
    }

    const payload = {
      asset_id: assetIdNum,
      user_id: String(user_id).trim()
    };

    try {
      const response = await fetch(`http://127.0.0.1:8000/api/assets/unassign`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      if (!response.ok) {
        const errorMsg = data.detail || data.message || `HTTP ${response.status}: ${response.statusText}`;
        throw new Error(errorMsg);
      }

      await Promise.all([fetchAssets(), fetchLog()]);
      // alert("Asset unassigned successfully");
    } catch (err) {
      setError("Failed to unassign asset: " + err.message);
    } finally {
      setUnassigningAssetId(null);
    }
  };

  const handleEditChange = (e) => {
    const { name, value } = e.target;
    setEditForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleUpdateAsset = async () => {
    setEditSubmitting(true);
    setEditError(null);
    try {
      const response = await fetch(`http://127.0.0.1:8000/api/assets/${editForm.asset_id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          current_status: editForm.current_status,
          asset_status: editForm.asset_status,
        }),
      });
      if (!response.ok) throw new Error("Failed to update asset");
      await fetchAssets();
      setShowEditForm(false);
      //alert("Asset updated successfully");
    } catch (err) {
      setEditError(err.message);
    } finally {
      setEditSubmitting(false);
    }
  };

  const fetchAssets = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("http://127.0.0.1:8000/api/assets", {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });
      if (!response.ok) throw new Error(`Server error: ${response.status}`);
      const data = await response.json();
      setAssets(Array.isArray(data) ? data : (data.data ?? []));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => { fetchAssets(); }, [fetchAssets]);

  useEffect(() => {
    const interval = setInterval(() => fetchAssets(), 10000);
    return () => clearInterval(interval);
  }, [fetchAssets]);

  useEffect(() => {
    const handleFocus = () => fetchAssets();
    window.addEventListener("focus", handleFocus);
    return () => window.removeEventListener("focus", handleFocus);
  }, [fetchAssets]);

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
      if (!response.ok) throw new Error(`Server error: ${response.status}`);
      const data = await response.json();
      const allAssets = Array.isArray(data) ? data : (data.data ?? []);
      setLog(allAssets);
    } catch (err) {
      setError(err.message);
    } finally {
      setLogLoading(false);
    }
  }, [token]);

  function handleAddChange(e) {
    const { name, value } = e.target;
    setAddForm((prev) => ({
      ...prev,
      [name]: name === "model_id" ? Number(value) : value
    }));
  }

  const handleAddAsset = async () => {
    const { model_id, serial_number, purchase_date, warranty_expiry, current_status, asset_type, org_name } = addForm;
    if (!model_id || !serial_number || !purchase_date || !warranty_expiry || !current_status || !asset_type || !org_name) {
      setAddError("Please fill in all required fields.");
      return;
    }
    setAddSubmitting(true);
    setAddError(null);
    try {
      const payload = { ...addForm, model_id: parseInt(addForm.model_id, 10) };
      const response = await fetch("http://127.0.0.1:8000/api/assets/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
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
  };

  const handleBulkFileChange = (e) => {
    const file = e.target.files?.[0] ?? null;
    setBulkFile(file);
    setBulkError(null);
    setBulkResult(null);
  };

  const handleBulkUpload = async () => {
    if (!bulkFile) { setBulkError("Please choose an Excel file."); return; }
    const formData = new FormData();
    formData.append("file", bulkFile);
    setBulkSubmitting(true);
    setBulkError(null);
    setBulkResult(null);
    try {
      const response = await fetch("http://127.0.0.1:8000/api/assets/bulk-upload", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      const data = await response.json();
      if (!response.ok) {
        const detail = data?.detail;
        const message = typeof detail === "string" ? detail : detail?.message || "Bulk upload failed.";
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

  const handleAssignChange = (e) => {
    setAssignForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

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
      if (!response.ok) throw new Error(`Failed to assign: ${response.status}`);
      await fetchAssets();
      setAssignForm(EMPTY_ASSIGN);
      setShowAssignForm(false);
      // alert("Asset assigned successfully");
    } catch (err) {
      setAssignError(err.message);
    } finally {
      setAssignSubmitting(false);
    }
  };

  // ── Exclude assigned AND "In repair" assets from assign dropdown ──
  const freeAssets = assets.filter(
    (a) =>
      a.asset_status !== "assigned" &&
      a.current_status !== "In repair"
  );

  const openPanel = (panel) => {
    setShowList(panel === "list");
    setShowAddForm(panel === "add");
    setShowAddOptions(false);
    setAddMode(panel === "add" ? "single" : "");
    setShowAssignForm(panel === "assign");
    setShowLog(panel === "log");
    setShowEditForm(false);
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
    if (mode === "single") { setAddForm(EMPTY_ASSET); setBulkFile(null); }
    else { setBulkFile(null); }
  };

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

    const matchesStatus = statusFilter === ""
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
            </button>
          </div>
          <div className="add-asset-menu">
            <button
              className={showAddOptions || showAddForm ? "btn-primary active" : "btn-primary"}
              onClick={toggleAddOptions}
            >
              + Add asset
            </button>
            {showAddOptions && (
              <div className="add-asset-dropdown">
                <button className="add-asset-option" type="button" onClick={() => handleAddModeSelect("single")}>
                  Add single asset
                </button>
                <button className="add-asset-option" type="button" onClick={() => handleAddModeSelect("bulk")}>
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

      {/* ══ LIST ASSETS ══ */}
      {showList && (
        <>
          <StatsBar />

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
                    <th>Asset id</th>
                    <th>Purchase date</th>
                    <th>Warranty date</th>
                    <th>Status</th>
                    <th>Asset type</th>
                    <th>Brand</th>
                    <th>Organization name</th>
                    <th>Asset status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAssets.map((asset) => (
                    <tr key={asset.asset_id}>
                      <td className="td-mono">{asset.serial_number}</td>
                      <td className="td-muted">{asset.model_id}</td>
                      <td>{asset.asset_id}</td>
                      <td className="td-muted">{asset.purchase_date}</td>
                      <td className="td-muted">{asset.warranty_expiry}</td>
                      <td>
                        <span className={`status-badge ${asset.current_status}`}>
                          {asset.current_status}
                        </span>
                      </td>
                      <td className="td-muted">{asset.asset_type}</td>
                      <td className="td-muted">{asset.brand}</td>
                      <td className="td-muted">{asset.organization_name}</td>

                      {/* ── Asset status: show "Under Maintenance" if In repair ── */}
                      <td className="td-muted">
                        {asset.current_status === "In repair" ? (
                          <span className="status-badge1 repair">🔧 Under Maintenance</span>
                        ) : (
                          <span className={`status-badge1 ${asset.asset_status === "assigned" ? "assigned" : "available"}`}>
                            {asset.asset_status}
                          </span>
                        )}
                      </td>

                      {/* ── Actions ── */}
                      <td className="td-muted" style={{ display: "flex", gap: "6px", alignItems: "center" }}>

                        {/* History — always visible */}
                        <button
                          className="btn-ghost btn-small"
                          onClick={() => handleViewHistory(asset.asset_id)}
                        >
                          📜 History
                        </button>

                        {/* Send to Repair — only for active, non-assigned assets */}
                        {asset.current_status === "active" && asset.asset_status !== "assigned" && (
                          <button
                            className="btn-repair btn-small"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSendToRepair(asset);
                            }}
                          >
                            🔧 Send to Repair
                          </button>
                        )}

                        {/* Mark Active — only for In repair assets */}
                        {asset.current_status === "In repair" && (
                          <button
                            className="btn-warning btn-small"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleMarkAsActive(asset);
                            }}
                          >
                            ✅ Mark Active
                          </button>
                        )}

                      </td>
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
                  <input className="form-input" type="number" name="model_id" placeholder="e.g. 5" value={addForm.model_id} onChange={handleAddChange} />
                </div>
                <div className="form-field">
                  <label className="form-label">Serial number <span className="required">*</span></label>
                  <input className="form-input" type="text" name="serial_number" placeholder="21k1a07" value={addForm.serial_number} onChange={handleAddChange} />
                </div>
              </div>

              <div className="form-row-2">
                <div className="form-field">
                  <label className="form-label">Purchase date <span className="required">*</span></label>
                  <input className="form-input" type="date" name="purchase_date" value={addForm.purchase_date} onChange={handleAddChange} />
                </div>
                <div className="form-field">
                  <label className="form-label">Warranty expiry</label>
                  <input className="form-input" type="date" name="warranty_expiry" value={addForm.warranty_expiry} onChange={handleAddChange} />
                </div>
              </div>

              <div className="form-row-2">
                <div className="form-field">
                  <label className="form-label">Status <span className="required">*</span></label>
                  <select className="form-input form-select" name="current_status" value={addForm.current_status} onChange={handleAddChange}>
                    <option value="" disabled>Select status</option>
                    {STATUS.map((c) => (<option key={c} value={c}>{c}</option>))}
                  </select>
                </div>
              </div>

              <div className="form-field">
                <label className="form-label">Asset_id <span className="required">*</span></label>
                <input className="form-input" type="number" name="asset_id" placeholder="e.g.7" value={addForm.asset_id} onChange={handleAddChange} />
              </div>
              <div className="form-field">
                <label className="form-label">Asset_type <span className="required">*</span></label>
                <input className="form-input" type="text" name="asset_type" placeholder="e.g. Laptop" value={addForm.asset_type} onChange={handleAddChange} />
              </div>
              <div className="form-field">
                <label className="form-label">ORGANIZATION_NAME <span className="required">*</span></label>
                <input className="form-input" type="text" name="org_name" placeholder="e.g.maa" value={addForm.org_name} onChange={handleAddChange} />
              </div>

              <div className="form-actions">
                <button className="btn-primary" onClick={handleAddAsset} disabled={addSubmitting}>
                  {addSubmitting ? "Saving..." : "Save asset"}
                </button>
                <button className="btn-ghost" onClick={() => { setShowAddForm(false); setAddMode(""); setAddForm(EMPTY_ASSET); setAddError(null); }} disabled={addSubmitting}>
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
                <input className="form-input" type="file" accept=".xlsx,.xls" onChange={handleBulkFileChange} />
              </div>

              <div className="bulk-upload-note">Accepted files: `.xlsx` and `.xls`</div>

              {bulkResult?.required_columns?.length > 0 && (
                <div className="bulk-upload-meta">Required columns: {bulkResult.required_columns.join(", ")}</div>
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
                <button className="btn-primary" onClick={handleBulkUpload} disabled={bulkSubmitting}>
                  {bulkSubmitting ? "Uploading..." : "Upload file"}
                </button>
                <button className="btn-ghost" onClick={() => { setShowAddForm(false); setAddMode(""); setBulkFile(null); setBulkError(null); setBulkResult(null); }} disabled={bulkSubmitting}>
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
            <div className="info-banner">
              No assets available to assign. Assets under repair must be marked Active by admin first.
            </div>
          )}

          <div className="form-field">
            <label className="form-label">Asset <span className="required">*</span></label>
            <select className="form-input form-select" name="asset_id" value={assignForm.asset_id} onChange={handleAssignChange}>
              <option value="" disabled>Select a free asset</option>
              {freeAssets.map((a) => (
                <option key={a.asset_id} value={a.asset_id}>
                  {a.asset_type}{a.serial_number && ` (${a.serial_number}-${a.brand ? ` ${a.brand}` : ""})`}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label className="form-label">User <span className="required">*</span></label>
            <select className="form-input form-select" name="user_id" value={assignForm.user_id} onChange={handleAssignChange}>
              <option value="" disabled>Select a user</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>{u.first_name} {u.last_name}</option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label className="form-label">Assignment date <span className="required">*</span></label>
            <input className="form-input" type="date" name="assignment_date" value={assignForm.assignment_date} onChange={handleAssignChange} />
          </div>

          <div className="form-actions">
            <button className="btn-primary" onClick={handleAssign} disabled={assignSubmitting || freeAssets.length === 0}>
              {assignSubmitting ? "Assigning..." : "Assign"}
            </button>
            <button className="btn-ghost" onClick={() => { setShowAssignForm(false); setAssignForm(EMPTY_ASSIGN); setAssignError(null); }} disabled={assignSubmitting}>
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* ══ ASSET LOG ══ */}
      {showLog && (
        <div>
          <p className="log-note">Showing assigned assets only.</p>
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
                    <th>Brand</th>
                    <th>Assigned Date</th>
                    <th>Action</th>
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
                      <td>
                        {asset_management.asset_status?.toLowerCase() === "assigned" && (
                          <button
                            className="btn-danger"
                            onClick={() => handleUnassign(asset_management.asset_id, asset_management.user_name)}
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

      {/* ══ EDIT FORM ══ */}
      {showEditForm && (
        <div className="form-card">
          <p className="form-title">Edit Asset</p>
          {editError && <div className="error-banner">{editError}</div>}

          <div className="form-field">
            <label>Status</label>
            <select name="current_status" value={editForm.current_status} onChange={handleEditChange}>
              <option value="">Select</option>
              <option value="active">Active</option>
              <option value="In repair">In repair</option>
              <option value="retired">Retired</option>
            </select>
          </div>

          <div className="form-field">
            <label>Asset Status</label>
            <select name="asset_status" value={editForm.asset_status} onChange={handleEditChange}>
              <option value="available">Available</option>
              <option value="assigned">Assigned</option>
            </select>
          </div>

          <div className="form-actions">
            <button className="btn-primary" onClick={handleUpdateAsset} disabled={editSubmitting}>
              {editSubmitting ? "Updating..." : "Update"}
            </button>
            <button className="btn-ghost" onClick={() => setShowEditForm(false)}>Cancel</button>
          </div>
        </div>
      )}

      {/* ══ HISTORY MODAL ══ */}
      {showHistoryModal && (
        <AssetHistory
          assetId={selectedAssetForHistory}
          onClose={() => setShowHistoryModal(false)}
        />
      )}
      
      {/* ══ MARK ACTIVE MODAL (In repair → active) ══ */}
      {showRepairModal && repairAsset && (
        <div style={{
          position: "fixed", top: 0, left: 0, right: 0, bottom: 0,
          background: "rgba(0,0,0,0.45)",
          zIndex: 9999,
          display: "flex", alignItems: "center", justifyContent: "center",
        }}>
          <div className="form-card" style={{ width: "440px", zIndex: 10000 }}>
            <p className="form-title">✅ Mark Asset as Active</p>

            <p style={{ color: "var(--muted)", fontSize: "13px", marginBottom: "16px" }}>
              Asset ID: <strong>{repairAsset.asset_id}</strong> &nbsp;|&nbsp;
              Type: <strong>{repairAsset.asset_type}</strong> &nbsp;|&nbsp;
              Serial: <strong>{repairAsset.serial_number}</strong>
            </p>

            {repairError && <div className="error-banner">{repairError}</div>}

            <div className="form-field">
              <label className="form-label">Repair Start Date</label>
              <input
                className="form-input"
                type="date"
                value={repairStartDate}
                onChange={(e) => setRepairStartDate(e.target.value)}
              />
              <small style={{ color: "var(--muted)", fontSize: "11px" }}>
                Used to calculate total repair duration saved in history.
              </small>
            </div>

            <div className="form-field" style={{ marginTop: "12px" }}>
              <label className="form-label">
                Repair Details / Comment <span className="required">*</span>
              </label>
              <textarea
                className="form-input"
                rows={4}
                placeholder="Describe what was repaired, parts replaced, reason for repair, etc..."
                value={repairNotes}
                onChange={(e) => setRepairNotes(e.target.value)}
                style={{ resize: "vertical", fontFamily: "inherit" }}
              />
            </div>

            <div className="form-actions" style={{ marginTop: "16px" }}>
              <button className="btn-primary" onClick={handleRepairComplete} disabled={repairSubmitting}>
                {repairSubmitting ? "Saving..." : "Confirm & Mark Active"}
              </button>
              <button
                className="btn-ghost"
                onClick={() => { setShowRepairModal(false); setRepairAsset(null); setRepairError(null); }}
                disabled={repairSubmitting}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══ SEND TO REPAIR MODAL (active → In repair) ══ */}
      {showSendRepairModal && sendRepairAsset && (
        <div style={{
          position: "fixed", top: 0, left: 0, right: 0, bottom: 0,
          background: "rgba(0,0,0,0.45)",
          zIndex: 9999,
          display: "flex", alignItems: "center", justifyContent: "center",
        }}>
          <div className="form-card" style={{ width: "440px", zIndex: 10000 }}>
            <p className="form-title">🔧 Send Asset to Repair</p>

            <p style={{ color: "var(--muted)", fontSize: "13px", marginBottom: "16px" }}>
              Asset ID: <strong>{sendRepairAsset.asset_id}</strong> &nbsp;|&nbsp;
              Type: <strong>{sendRepairAsset.asset_type}</strong> &nbsp;|&nbsp;
              Serial: <strong>{sendRepairAsset.serial_number}</strong>
            </p>

            {sendRepairError && <div className="error-banner">{sendRepairError}</div>}

            <div className="form-field">
              <label className="form-label">
                <span className="required">*</span>
              </label>
              <textarea
                className="form-input"
                rows={4}
                placeholder="Describe the issue, damage, or reason for sending to repair..."
                value={sendRepairNotes}
                onChange={(e) => setSendRepairNotes(e.target.value)}
                style={{ resize: "vertical", fontFamily: "inherit" }}
              />
            </div>

            <div className="form-actions" style={{ marginTop: "16px" }}>
              <button className="btn-primary" onClick={handleSendRepairSubmit} disabled={sendRepairSubmitting}>
                {sendRepairSubmitting ? "Saving..." : "Confirm Send to Repair"}
              </button>
              <button
                className="btn-ghost"
                onClick={() => { setShowSendRepairModal(false); setSendRepairAsset(null); setSendRepairError(null); }}
                disabled={sendRepairSubmitting}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default Assets;