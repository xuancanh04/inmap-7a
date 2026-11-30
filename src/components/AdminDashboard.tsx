import React, { useState, useMemo } from 'react';
import { MapCanvas } from './MapCanvas';
import { RoomListManager } from './RoomListManager';
import { useMapStore } from '../store/useMapStore';
import type { BeaconDevice } from '../types';

export function AdminDashboard({ onLogout }: { onLogout?: () => void }) {
  const beacons = useMapStore((s) => s.beacons);
  const setBeacons = useMapStore((s) => s.setBeacons);
  const activeBeaconMinor = useMapStore((s) => s.activeBeaconMinor);
  const simulateNearestBeacon = useMapStore((s) => s.simulateNearestBeacon);
  const currentFloor = useMapStore((s) => s.currentFloor);
  const setCurrentFloor = useMapStore((s) => s.setCurrentFloor);
  const floors = useMapStore((s) => s.floors);
  const userPosition = useMapStore((s) => s.userPosition);
  const rooms = useMapStore((s) => s.rooms);
  const updateRoom = useMapStore((s) => s.updateRoom);
  const removeRoom = useMapStore((s) => s.removeRoom);
  const addFloor = useMapStore((s) => s.addFloor);
  const removeFloor = useMapStore((s) => s.removeFloor);
  const builderMode = useMapStore((s) => s.builderMode);
  const toggleBuilderMode = useMapStore((s) => s.toggleBuilderMode);
  const builderPoints = useMapStore((s) => s.builderPoints);

  const [activeTab, setActiveTab] = useState<'rooms' | 'beacons' | 'measure' | 'add'>('rooms');
  const [measurePoints, setMeasurePoints] = useState<{ x: number; z: number }[]>([]);
  const [showAddFloorModal, setShowAddFloorModal] = useState(false);
  const [floorToDelete, setFloorToDelete] = useState<{ id: number; name: string } | null>(null);
  const [newFloorNumber, setNewFloorNumber] = useState<number>(2);
  const [newFloorName, setNewFloorName] = useState('');
  const [newFloorImage, setNewFloorImage] = useState<string>('');
  const [editingRoomId, setEditingRoomId] = useState<string | null>(null);
  const [editingRoomName, setEditingRoomName] = useState('');
  const [editingRoomDesc, setEditingRoomDesc] = useState('');
  const [editingDoorSide, setEditingDoorSide] = useState<string>('auto');
  const [editingNoWall, setEditingNoWall] = useState<boolean>(false);
  const [editingWallColor, setEditingWallColor] = useState<string>('#38bdf8');
  const [roomSearchFilter, setRoomSearchFilter] = useState('');
  const [searchFilter, setSearchFilter] = useState('');

  const [isPickingBeaconPoint, setIsPickingBeaconPoint] = useState(false);
  const clickedCoords = useMapStore((s) => s.clickedCoords);
  const adminMode = useMapStore((s) => s.adminMode);
  const toggleAdminMode = useMapStore((s) => s.toggleAdminMode);

  const [newBeaconName, setNewBeaconName] = useState('');
  const [newBeaconMinor, setNewBeaconMinor] = useState<number | string>(
    beacons.length > 0 ? Math.max(...beacons.map((b) => b.minor)) + 1 : 1
  );
  const [newBeaconFloor, setNewBeaconFloor] = useState(currentFloor);
  const [newBeaconX, setNewBeaconX] = useState<number | string>(20);
  const [newBeaconZ, setNewBeaconZ] = useState<number | string>(20);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editMinor, setEditMinor] = useState<number | string>(1);
  const [editX, setEditX] = useState<number | string>(20);
  const [editZ, setEditZ] = useState<number | string>(20);

  const [isMobile, setIsMobile] = useState(() => typeof window !== 'undefined' ? window.innerWidth <= 768 : false);
  const [mobileView, setMobileView] = useState<'sidebar' | 'map'>('sidebar');

  React.useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Lắng nghe click sàn 3D khi đang ở Tab "Đo Đạc & Tọa Độ"
  React.useEffect(() => {
    if (activeTab === 'measure' && clickedCoords.length > 0) {
      const last = clickedCoords[clickedCoords.length - 1];
      // Dùng timeout nhỏ để tránh setState đồng bộ trong effect body
      const timer = setTimeout(() => {
        setMeasurePoints((prev) => {
          if (prev.length > 0 && prev[prev.length - 1].x === last.x && prev[prev.length - 1].z === last.z) {
            return prev;
          }
          return [...prev, last].slice(-10);
        });
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [clickedCoords, activeTab]);

  // Khi đang ở chế độ chấm tọa độ để thêm Beacon mới
  React.useEffect(() => {
    if (isPickingBeaconPoint && clickedCoords.length > 0) {
      const last = clickedCoords[clickedCoords.length - 1];
      const timer = setTimeout(() => {
        setNewBeaconX(last.x);
        setNewBeaconZ(last.z);
        setIsPickingBeaconPoint(false);
        if (adminMode && activeTab !== 'measure') toggleAdminMode();
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [clickedCoords, isPickingBeaconPoint, adminMode, activeTab, toggleAdminMode]);

  // Tự động bật adminMode (để hứng sự kiện click sàn) khi chuyển sang tab đo đạc
  React.useEffect(() => {
    if (activeTab === 'measure') {
      if (!adminMode) toggleAdminMode();
    }
  }, [activeTab, adminMode, toggleAdminMode]);

  const startEdit = (b: BeaconDevice) => {
    setEditingId(b.id);
    setEditName(b.name);
    setEditMinor(b.minor);
    setEditX(b.position.x);
    setEditZ(b.position.z);
  };

  const saveEdit = (id: string) => {
    setBeacons(
      beacons.map((b) =>
        b.id === id
          ? {
              ...b,
              name: editName,
              minor: Number(editMinor),
              position: { x: Number(editX), z: Number(editZ) },
            }
          : b
      )
    );
    setEditingId(null);
  };

  const handleAddBeacon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBeaconName.trim()) return;
    const newB = {
      id: `beacon-${Date.now()}`,
      name: newBeaconName.trim(),
      uuid: 'FDA50693-A4E2-4FB1-AFCF-C6EB07647825',
      major: 10001,
      minor: Number(newBeaconMinor),
      txPower: -59,
      floor: Number(newBeaconFloor),
      position: { x: Number(newBeaconX), z: Number(newBeaconZ) },
    };
    setBeacons([...beacons, newB]);
    setNewBeaconName('');
    setNewBeaconMinor(newB.minor + 1);
    setActiveTab('beacons');
  };

  const handleDeleteBeacon = (id: string) => {
    if (window.confirm('Bạn có chắc muốn xóa Beacon này?')) {
      setBeacons(beacons.filter((b) => b.id !== id));
    }
  };

  const filteredBeacons = useMemo(() => {
    return beacons
      .filter((b) => b.floor === currentFloor)
      .filter((b) => {
        if (!searchFilter.trim()) return true;
        const q = searchFilter.toLowerCase();
        return b.name.toLowerCase().includes(q) || String(b.minor).includes(q);
      });
  }, [beacons, currentFloor, searchFilter]);

  return (
    <div style={styles.shell}>
      <header style={{
        ...styles.topNav,
        padding: isMobile ? '0 12px' : '0 24px',
        height: isMobile ? 54 : 60,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: isMobile ? 8 : 14 }}>
          <div style={{ ...styles.logoBadge, width: isMobile ? 30 : 36, height: isMobile ? 30 : 36 }}>
            <img src="/logo.png" alt="Logo" style={{ width: isMobile ? 22 : 28, height: isMobile ? 22 : 28, objectFit: 'contain' }} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ ...styles.appName, fontSize: isMobile ? 14 : 16 }}>INMAP 7A</span>
              <span style={styles.adminPill}>ADMIN</span>
            </div>
            {!isMobile && <div style={styles.hospitalText}>Bệnh Viện Quân Y 7A • Quản Trị Hạ Tầng BLE & Bản Đồ 3D</div>}
          </div>
        </div>

        {!isMobile ? (
          <div style={styles.statusChips}>
            {/* Nút Bật Room Builder Dựng Tường / Phòng trực tiếp */}
            <button
              type="button"
              onClick={toggleBuilderMode}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '6px 14px',
                borderRadius: 10,
                background: builderMode ? '#0284c7' : 'rgba(56, 189, 248, 0.15)',
                color: '#ffffff',
                border: builderMode ? '1.5px solid #38bdf8' : '1px solid rgba(56, 189, 248, 0.35)',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
                boxShadow: builderMode ? '0 0 16px rgba(56, 189, 248, 0.4)' : 'none',
              }}
              title="Click các điểm trên sàn để vẽ tường & tạo phòng mới"
            >
              <span>{builderMode ? 'Đang vẽ tường...' : 'Vẽ tường / Tạo phòng'}</span>
              {builderPoints.length > 0 && (
                <span style={{
                  padding: '1px 6px',
                  borderRadius: 8,
                  background: '#ef4444',
                  fontSize: 10,
                }}>
                  {builderPoints.length} điểm
                </span>
              )}
            </button>

            <div style={styles.chipDivider} />
            <div style={styles.chipItem}>
              <span style={{ color: '#60a5fa' }}>📡 Beacons:</span>
              <strong>{beacons.length} mốc</strong>
            </div>
            <div style={styles.chipDivider} />
            <div style={styles.chipItem}>
              <span style={{ color: '#34d399' }}>🟢 Đang bắt:</span>
              <strong>{activeBeaconMinor ? `Minor ${activeBeaconMinor}` : 'Chưa có'}</strong>
            </div>
            <div style={styles.chipDivider} />
            <div style={styles.chipItem}>
              <span style={{ color: '#f59e0b' }}>📍 Vị trí:</span>
              <strong>{userPosition ? `X:${userPosition.x.toFixed(1)} Z:${userPosition.z.toFixed(1)}` : 'Đang đợi'}</strong>
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button
              onClick={() => setMobileView(mobileView === 'sidebar' ? 'map' : 'sidebar')}
              style={{
                padding: '5px 10px',
                borderRadius: 8,
                background: mobileView === 'map' ? 'rgba(56, 189, 248, 0.25)' : 'rgba(255, 255, 255, 0.1)',
                border: mobileView === 'map' ? '1px solid #38bdf8' : '1px solid rgba(255, 255, 255, 0.15)',
                color: mobileView === 'map' ? '#38bdf8' : '#ffffff',
                fontSize: 11,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {mobileView === 'sidebar' ? '🗺 Xem Bản Đồ' : '⚙ Cấu Hình'}
            </button>
          </div>
        )}

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {/* Nút Xem Bản Đồ - Tone xanh biển công nghệ, rõ ràng, thanh lịch */}
          <button
            onClick={() => {
              window.location.hash = '';
              window.history.pushState(null, '', '/');
              window.location.pathname = '/';
            }}
            style={{
              padding: isMobile ? '7px 14px' : '8px 18px',
              borderRadius: 10,
              background: 'rgba(56, 189, 248, 0.12)',
              border: '1px solid rgba(56, 189, 248, 0.35)',
              color: '#38bdf8',
              fontSize: isMobile ? 11.5 : 12.5,
              fontWeight: 700,
              cursor: 'pointer',
              transition: 'all 0.2s ease',
            }}
            title="Về xem bản đồ người dùng (giữ phiên đăng nhập)"
          >
            Xem Bản Đồ
          </button>

          {/* Nút Đăng Xuất - Tone đỏ tinh tế, rõ ràng */}
          <button
            onClick={() => {
              if (onLogout) {
                onLogout();
              } else {
                try {
                  localStorage.removeItem('inmap7a_admin_auth');
                } catch {
                  // Ignore storage error
                }
                window.location.hash = '';
                window.history.pushState(null, '', '/');
                window.location.pathname = '/';
              }
            }}
            style={{
              padding: isMobile ? '7px 14px' : '8px 18px',
              borderRadius: 10,
              background: 'rgba(239, 68, 68, 0.12)',
              border: '1px solid rgba(239, 68, 68, 0.35)',
              color: '#f87171',
              fontSize: isMobile ? 11.5 : 12.5,
              fontWeight: 700,
              cursor: 'pointer',
              transition: 'all 0.2s ease',
            }}
            title="Đăng xuất hoàn toàn và khóa quyền quản trị"
          >
            Đăng Xuất
          </button>
        </div>
      </header>

      <div style={{
        ...styles.mainLayout,
        flexDirection: 'row',
      }}>
        <aside style={{
          ...styles.sidebar,
          width: isMobile ? '100%' : 440,
          display: isMobile && mobileView !== 'sidebar' ? 'none' : 'flex',
        }}>
          {/* CSS cho hiệu ứng Hover hiển thị nút Xóa Tầng (Phương án 3) */}
          <style>{`
            .floor-tab-item .floor-delete-btn {
              opacity: 0;
              pointer-events: none;
              transform: translateY(-50%) scale(0.8);
              transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
            }
            .floor-tab-item:hover .floor-delete-btn {
              opacity: 1;
              pointer-events: auto;
              transform: translateY(-50%) scale(1);
            }
            .floor-tab-item:hover .floor-main-btn {
              padding-right: 28px !important;
            }
          `}</style>

          <div style={styles.floorTabs}>
            {floors.map((f) => {
              const isActive = currentFloor === f.id;
              const roomsInFloor = rooms.filter((r) => r.floor === f.id).length;
              const beaconsInFloor = beacons.filter((b) => b.floor === f.id).length;

              return (
                <div
                  key={f.id}
                  className="floor-tab-item"
                  style={{
                    position: 'relative',
                    display: 'flex',
                    alignItems: 'center',
                    flex: 1,
                  }}
                >
                  <button
                    onClick={() => setCurrentFloor(f.id)}
                    className="floor-main-btn"
                    style={{
                      ...styles.floorBtn,
                      width: '100%',
                      padding: '8px 12px',
                      ...(isActive ? styles.floorBtnActive : {}),
                      transition: 'padding-right 0.2s ease, background 0.15s ease',
                    }}
                  >
                    {f.id === 0 ? 'Tầng Trệt' : `Tầng ${f.id}`}
                  </button>

                  {/* Nút xóa tầng: Ẩn mặc định, chỉ hiện khi rê chuột Hover vào tab tầng */}
                  {floors.length > 1 && (
                    <button
                      className="floor-delete-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        setFloorToDelete({ id: f.id, name: f.name || (f.id === 0 ? 'Tầng Trệt' : `Tầng ${f.id}`) });
                      }}
                      style={{
                        position: 'absolute',
                        right: 5,
                        top: '50%',
                        width: 18,
                        height: 18,
                        borderRadius: 9,
                        background: 'rgba(239, 68, 68, 0.85)',
                        border: '1px solid #ef4444',
                        color: '#ffffff',
                        fontSize: 10,
                        fontWeight: 900,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        padding: 0,
                        lineHeight: 1,
                        boxShadow: '0 2px 6px rgba(239, 68, 68, 0.4)',
                      }}
                      title={`Xóa ${f.name || `Tầng ${f.id}`} (${roomsInFloor} phòng, ${beaconsInFloor} beacon)`}
                    >
                      ✕
                    </button>
                  )}
                </div>
              );
            })}

            {/* Nút Thêm Tầng Mới (kích thước gọn gàng, cân đối) */}
            <button
              onClick={() => {
                const maxFloorId = floors.length > 0 ? Math.max(...floors.map((f) => f.id)) : 1;
                setNewFloorNumber(maxFloorId + 1);
                setNewFloorName(`Tầng ${maxFloorId + 1} — Khu Khám Bệnh & Chuyên Khoa`);
                setNewFloorImage('');
                setShowAddFloorModal(true);
              }}
              style={{
                ...styles.floorBtn,
                flex: 'none',
                padding: '8px 12px',
                background: 'rgba(56, 189, 248, 0.12)',
                color: '#38bdf8',
                border: '1px dashed rgba(56, 189, 248, 0.5)',
                fontWeight: 700,
                fontSize: 11.5,
                whiteSpace: 'nowrap',
              }}
              title="Thêm tầng mới cho bệnh viện"
            >
              + Thêm Tầng
            </button>
          </div>

          <div style={styles.subTabs}>
            <button
              onClick={() => setActiveTab('rooms')}
              style={{
                ...styles.subTabBtn,
                ...(activeTab === 'rooms' ? styles.subTabBtnActive : {}),
              }}
            >
              Phòng ({rooms.filter((r) => r.floor === currentFloor).length})
            </button>
            <button
              onClick={() => setActiveTab('beacons')}
              style={{
                ...styles.subTabBtn,
                ...(activeTab === 'beacons' ? styles.subTabBtnActive : {}),
              }}
            >
              Beacons ({filteredBeacons.length})
            </button>
            <button
              onClick={() => setActiveTab('measure')}
              style={{
                ...styles.subTabBtn,
                ...(activeTab === 'measure' ? styles.subTabBtnActive : {}),
              }}
              title="Click xem tọa độ và đo khoảng cách giữa các điểm trên sàn 3D"
            >
              Tọa Độ & Đo Đạc
            </button>
            <button
              onClick={() => setActiveTab('add')}
              style={{
                ...styles.subTabBtn,
                ...(activeTab === 'add' ? styles.subTabBtnActive : {}),
              }}
            >
              Thêm Mới
            </button>
          </div>

          <div style={styles.tabContent}>
            {activeTab === 'rooms' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <input
                  type="text"
                  placeholder="Tìm kiếm phòng..."
                  value={roomSearchFilter}
                  onChange={(e) => setRoomSearchFilter(e.target.value)}
                  style={styles.searchInput}
                />

                <div style={{ fontSize: 11, color: '#94a3b8', padding: '2px 4px' }}>
                  Tên phòng sửa tại đây sẽ <strong>đồng bộ ngay lập tức</strong> sang giao diện tìm kiếm và dẫn đường.
                </div>

                {/* Nút hành động nhanh: Bắt đầu vẽ phòng cho tầng này */}
                <button
                  type="button"
                  onClick={toggleBuilderMode}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    padding: '10px 14px',
                    borderRadius: 12,
                    background: builderMode ? '#0284c7' : 'rgba(56, 189, 248, 0.15)',
                    color: '#ffffff',
                    border: builderMode ? '1.5px solid #38bdf8' : '1px solid rgba(56, 189, 248, 0.3)',
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: 'pointer',
                    boxShadow: builderMode ? '0 0 16px rgba(56, 189, 248, 0.35)' : 'none',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <span>{builderMode ? 'Đang chế độ vẽ tường (Click sàn)' : '+ Vẽ tường & tạo phòng mới'}</span>
                </button>

                {rooms.filter((r) => r.floor === currentFloor).length === 0 && (
                  <div style={{
                    padding: '24px 16px',
                    textAlign: 'center',
                    background: 'rgba(255, 255, 255, 0.02)',
                    borderRadius: 14,
                    border: '1px dashed rgba(255, 255, 255, 0.12)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 10,
                  }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: '#f8fafc' }}>
                      Tầng {currentFloor} hiện chưa có phòng nào!
                    </div>
                    <div style={{ fontSize: 11, color: '#94a3b8', maxWidth: 280, lineHeight: 1.5 }}>
                      Bấm nút <strong>"+ Vẽ tường & tạo phòng mới"</strong> ở trên, sau đó click các điểm góc trên mặt sàn để tự động dựng tường 3D và đục cửa.
                    </div>
                  </div>
                )}

                {rooms
                  .filter((r) => r.floor === currentFloor)
                  .filter((r) =>
                    r.name.toLowerCase().includes(roomSearchFilter.toLowerCase()) ||
                    r.description?.toLowerCase().includes(roomSearchFilter.toLowerCase())
                  )
                  .map((r) => {
                    const isEditing = editingRoomId === r.id;
                    return (
                      <div
                        key={r.id}
                        style={{
                          padding: 12,
                          borderRadius: 14,
                          background: 'rgba(255, 255, 255, 0.04)',
                          border: isEditing ? '1px solid #38bdf8' : '1px solid rgba(255, 255, 255, 0.08)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 8,
                          transition: 'all 0.15s ease',
                        }}
                      >
                        {isEditing ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid rgba(255, 255, 255, 0.08)', paddingBottom: 8 }}>
                              <span style={{ fontSize: 12, fontWeight: 700, color: '#38bdf8', letterSpacing: '0.04em' }}>
                                CHỈNH SỬA THÔNG TIN PHÒNG
                              </span>
                              <span style={{ fontSize: 11, color: '#64748b' }}>
                                ID: {r.id}
                              </span>
                            </div>

                            <div>
                              <label style={{ fontSize: 11, fontWeight: 600, color: '#94a3b8', display: 'block', marginBottom: 4 }}>
                                Tên phòng hiển thị
                              </label>
                              <input
                                type="text"
                                value={editingRoomName}
                                onChange={(e) => setEditingRoomName(e.target.value)}
                                placeholder="Nhập tên phòng..."
                                style={{
                                  ...styles.formInput,
                                  borderColor: 'rgba(56, 189, 248, 0.4)',
                                  background: 'rgba(15, 23, 42, 0.6)',
                                }}
                                autoFocus
                              />
                            </div>

                            <div>
                              <label style={{ fontSize: 11, fontWeight: 600, color: '#94a3b8', display: 'block', marginBottom: 4 }}>
                                Mô tả / Chức năng
                              </label>
                              <input
                                type="text"
                                value={editingRoomDesc}
                                onChange={(e) => setEditingRoomDesc(e.target.value)}
                                placeholder="Mô tả chức năng phòng..."
                                style={styles.formInput}
                              />
                            </div>

                            {/* Cấu hình cửa & tường 3D */}
                            <div style={{
                              padding: 12,
                              borderRadius: 10,
                              background: 'rgba(15, 23, 42, 0.45)',
                              border: '1px solid rgba(255, 255, 255, 0.08)',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: 10,
                            }}>
                              <div style={{ fontSize: 11, fontWeight: 700, color: '#e2e8f0', letterSpacing: '0.03em' }}>
                                CẤU HÌNH TƯỜNG & CỬA 3D
                              </div>

                              <div>
                                <label style={{ fontSize: 11, fontWeight: 500, color: '#94a3b8', display: 'block', marginBottom: 4 }}>
                                  Hướng mở cửa
                                </label>
                                <select
                                  value={editingDoorSide}
                                  onChange={(e) => setEditingDoorSide(e.target.value)}
                                  style={{ ...styles.formSelect, width: '100%' }}
                                >
                                  <option value="auto">Tự động (theo cạnh dài nhất)</option>
                                  <option value="north">Hướng Bắc (phía trên)</option>
                                  <option value="south">Hướng Nam (phía dưới)</option>
                                  <option value="east">Hướng Đông (bên phải)</option>
                                  <option value="west">Hướng Tây (bên trái)</option>
                                  <option value="none">Tường kín (không mở cửa)</option>
                                </select>
                              </div>

                              <div>
                                <label style={{ fontSize: 11, fontWeight: 500, color: '#94a3b8', display: 'block', marginBottom: 4 }}>
                                  Kiểu tường
                                </label>
                                <select
                                  value={editingNoWall ? 'true' : 'false'}
                                  onChange={(e) => setEditingNoWall(e.target.value === 'true')}
                                  style={{ ...styles.formSelect, width: '100%' }}
                                >
                                  <option value="false">Tường tiêu chuẩn (dựng tường quanh phòng)</option>
                                  <option value="true">Sảnh mở / Không gian thông (không dựng tường)</option>
                                </select>
                              </div>

                              <div>
                                <label style={{ fontSize: 11, fontWeight: 500, color: '#94a3b8', display: 'block', marginBottom: 4 }}>
                                  Màu tường phòng
                                </label>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                  <input
                                    type="color"
                                    value={editingWallColor}
                                    onChange={(e) => setEditingWallColor(e.target.value)}
                                    style={{
                                      width: 40,
                                      height: 32,
                                      padding: 0,
                                      border: '1px solid rgba(255, 255, 255, 0.2)',
                                      borderRadius: 6,
                                      cursor: 'pointer',
                                      background: 'transparent',
                                    }}
                                  />
                                  <span style={{ fontSize: 12, fontFamily: 'monospace', color: '#cbd5e1', fontWeight: 600 }}>
                                    {editingWallColor.toUpperCase()}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                              <button
                                type="button"
                                onClick={() => {
                                  if (editingRoomName.trim()) {
                                    updateRoom(r.id, {
                                      name: editingRoomName.trim(),
                                      description: editingRoomDesc.trim(),
                                      doorSide: editingDoorSide as 'north' | 'south' | 'east' | 'west' | 'none' | 'auto',
                                      noWall: editingNoWall,
                                      color: editingWallColor,
                                    });
                                  }
                                  setEditingRoomId(null);
                                }}
                                style={{
                                  flex: 1,
                                  padding: '9px 14px',
                                  borderRadius: 8,
                                  background: '#2563eb',
                                  color: '#ffffff',
                                  border: 'none',
                                  fontSize: 12,
                                  fontWeight: 600,
                                  cursor: 'pointer',
                                  boxShadow: '0 2px 6px rgba(37, 99, 235, 0.3)',
                                  transition: 'background 0.15s ease',
                                }}
                              >
                                Lưu thay đổi
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (window.confirm(`Bạn có chắc chắn muốn xóa phòng "${r.name}"?`)) {
                                    removeRoom(r.id);
                                    setEditingRoomId(null);
                                  }
                                }}
                                style={{
                                  padding: '9px 14px',
                                  borderRadius: 8,
                                  background: 'rgba(239, 68, 68, 0.15)',
                                  color: '#ef4444',
                                  border: '1px solid rgba(239, 68, 68, 0.3)',
                                  fontSize: 12,
                                  fontWeight: 600,
                                  cursor: 'pointer',
                                }}
                              >
                                Xóa phòng
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingRoomId(null)}
                                style={{
                                  padding: '9px 16px',
                                  borderRadius: 8,
                                  background: 'rgba(255, 255, 255, 0.08)',
                                  color: '#94a3b8',
                                  border: '1px solid rgba(255, 255, 255, 0.1)',
                                  fontSize: 12,
                                  fontWeight: 500,
                                  cursor: 'pointer',
                                }}
                              >
                                Hủy
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ fontSize: 13, fontWeight: 700, color: '#f8fafc', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {r.name}
                              </div>
                              <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {r.description || 'Chưa có mô tả'}
                              </div>
                            </div>

                            <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexShrink: 0 }}>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingRoomId(r.id);
                                  setEditingRoomName(r.name);
                                  setEditingRoomDesc(r.description || '');
                                  setEditingDoorSide(r.doorSide || 'auto');
                                  setEditingNoWall(Boolean(r.noWall));
                                  setEditingWallColor(r.color || '#38bdf8');
                                }}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 4,
                                  padding: '6px 12px',
                                  borderRadius: 10,
                                  background: 'rgba(56, 189, 248, 0.15)',
                                  color: '#38bdf8',
                                  border: '1px solid rgba(56, 189, 248, 0.3)',
                                  fontSize: 11,
                                  fontWeight: 700,
                                  cursor: 'pointer',
                                }}
                              >
                                Sửa
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (window.confirm(`Bạn có chắc chắn muốn xóa phòng "${r.name}"?`)) {
                                    removeRoom(r.id);
                                  }
                                }}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 4,
                                  padding: '6px 10px',
                                  borderRadius: 10,
                                  background: 'rgba(239, 68, 68, 0.12)',
                                  color: '#ef4444',
                                  border: '1px solid rgba(239, 68, 68, 0.25)',
                                  fontSize: 11,
                                  fontWeight: 700,
                                  cursor: 'pointer',
                                }}
                                title="Xóa phòng này"
                              >
                                Xóa
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
              </div>
            )}

            {activeTab === 'beacons' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <input
                  type="text"
                  placeholder="🔍 Tìm theo tên hoặc Minor ID..."
                  value={searchFilter}
                  onChange={(e) => setSearchFilter(e.target.value)}
                  style={styles.searchInput}
                />

                {filteredBeacons.length === 0 ? (
                  <div style={styles.emptyCard}>
                    Chưa có Beacon nào được kết nối ở Tầng {currentFloor}.
                    <br />
                    Hãy chuyển sang tab <strong>"⚡ Quét & USB"</strong> để bắt sóng thiết bị ngoài đời!
                  </div>
                ) : (
                  filteredBeacons.map((b) => {
                    const isActive = activeBeaconMinor === b.minor;
                    const isEditing = editingId === b.id;

                    if (isEditing) {
                      return (
                        <div key={b.id} style={styles.editCard}>
                          <div style={{ fontSize: 12, fontWeight: 700, color: '#facc15', marginBottom: 8 }}>
                            ✏ Sửa Mốc Beacon
                          </div>
                          <input
                            type="text"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            placeholder="Tên vị trí"
                            style={styles.editInput}
                          />
                          <div style={{ display: 'flex', gap: 6, margin: '6px 0' }}>
                            <input
                              type="number"
                              value={editMinor}
                              onChange={(e) => setEditMinor(Number(e.target.value))}
                              placeholder="Minor"
                              style={{ ...styles.editInput, flex: 1 }}
                              title="Minor ID"
                            />
                            <input
                              type="number"
                              step="0.5"
                              value={editX}
                              onChange={(e) => setEditX(Number(e.target.value))}
                              placeholder="X"
                              style={{ ...styles.editInput, flex: 1 }}
                              title="Tọa độ X"
                            />
                            <input
                              type="number"
                              step="0.5"
                              value={editZ}
                              onChange={(e) => setEditZ(Number(e.target.value))}
                              placeholder="Z"
                              style={{ ...styles.editInput, flex: 1 }}
                              title="Tọa độ Z"
                            />
                          </div>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button onClick={() => saveEdit(b.id)} style={styles.btnSave}>
                              Lưu Thay Đổi
                            </button>
                            <button onClick={() => setEditingId(null)} style={styles.btnCancel}>
                              Hủy
                            </button>
                          </div>
                        </div>
                      );
                    }

                    return (
                      <div
                        key={b.id}
                        style={{
                          ...styles.beaconCard,
                          borderColor: isActive ? '#10b981' : 'rgba(255, 255, 255, 0.08)',
                          background: isActive ? 'rgba(16, 185, 129, 0.12)' : 'rgba(255, 255, 255, 0.03)',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span style={styles.minorTag}>M:{b.minor}</span>
                            <div style={styles.beaconName}>{b.name}</div>
                          </div>
                          {isActive && <span style={styles.liveTag}>LIVE</span>}
                        </div>

                        <div style={styles.beaconMetaRow}>
                          <span style={styles.coordText}>
                            Tọa độ: <strong>({b.position.x}, {b.position.z})</strong>
                          </span>
                          <span style={{ color: '#64748b' }}>•</span>
                          <span style={{ fontSize: 11, color: '#94a3b8' }}>Tầng {b.floor}</span>
                          {userPosition && (
                            <>
                              <span style={{ color: '#64748b' }}>•</span>
                              <span style={{
                                fontSize: 11,
                                fontWeight: 700,
                                color: isActive ? '#34d399' : '#38bdf8',
                                background: isActive ? 'rgba(52, 211, 153, 0.15)' : 'rgba(56, 189, 248, 0.12)',
                                padding: '1px 6px',
                                borderRadius: 6,
                              }}>
                                Cách: {(Math.hypot(b.position.x - userPosition.x, b.position.z - userPosition.z) * 1.25).toFixed(1)}m
                              </span>
                            </>
                          )}
                        </div>

                        <div style={styles.beaconActions}>
                          <button
                            onClick={() => simulateNearestBeacon(b.minor)}
                            style={styles.btnTrigger}
                            title="Mô phỏng kích hoạt mốc này"
                          >
                            ▶ Phát Sóng Thử
                          </button>
                          <div style={{ display: 'flex', gap: 4 }}>
                            <button onClick={() => startEdit(b)} style={styles.btnIconEdit} title="Sửa">
                              ✏
                            </button>
                            <button
                              onClick={() => handleDeleteBeacon(b.id)}
                              style={styles.btnIconDelete}
                              title="Xóa"
                            >
                              🗑
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {activeTab === 'measure' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{
                  padding: 14,
                  borderRadius: 14,
                  background: 'rgba(56, 189, 248, 0.08)',
                  border: '1px solid rgba(56, 189, 248, 0.25)',
                }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: '#38bdf8', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span>📐</span>
                    <span>CÔNG CỤ ĐO TỌA ĐỘ & KHOẢNG CÁCH (X, Z)</span>
                  </div>
                  <div style={{ fontSize: 11, color: '#94a3b8', lineHeight: 1.5 }}>
                    Click chuột vào bất kỳ vị trí nào trên bản đồ 3D để xem ngay <strong>tọa độ thực tế</strong>. Click 2 điểm liên tiếp để đo <strong>khoảng cách mét</strong>.
                  </div>
                </div>

                {/* Kết quả đo đạc giữa 2 điểm gần nhất */}
                {measurePoints.length >= 2 && (() => {
                  const pA = measurePoints[measurePoints.length - 2];
                  const pB = measurePoints[measurePoints.length - 1];
                  const distModel = Math.hypot(pB.x - pA.x, pB.z - pA.z);
                  const distRealMeters = (distModel * 1.25).toFixed(2);
                  return (
                    <div style={{
                      padding: 12,
                      borderRadius: 12,
                      background: 'rgba(16, 185, 129, 0.12)',
                      border: '1px solid rgba(16, 185, 129, 0.35)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 6,
                    }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: '#34d399', letterSpacing: '0.04em' }}>
                        📏 KHOẢNG CÁCH GIỮA 2 ĐIỂM VỪA CLICK
                      </div>
                      <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                        <span style={{ fontSize: 24, fontWeight: 800, color: '#10b981' }}>
                          {distRealMeters} mét
                        </span>
                        <span style={{ fontSize: 11, color: '#94a3b8' }}>
                          (Tọa độ 3D: ΔX={Math.abs(pB.x - pA.x).toFixed(1)}, ΔZ={Math.abs(pB.z - pA.z).toFixed(1)})
                        </span>
                      </div>
                      <div style={{ fontSize: 11, color: '#cbd5e1' }}>
                        Từ ({pA.x}, {pA.z}) ➜ Đến ({pB.x}, {pB.z})
                      </div>
                    </div>
                  );
                })()}

                {/* Danh sách các điểm đã click */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: '#f8fafc' }}>
                    Điểm đã chấm ({measurePoints.length})
                  </span>
                  {measurePoints.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setMeasurePoints([])}
                      style={{
                        padding: '4px 10px',
                        borderRadius: 6,
                        background: 'rgba(239, 68, 68, 0.15)',
                        color: '#ef4444',
                        border: '1px solid rgba(239, 68, 68, 0.3)',
                        fontSize: 11,
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      Xóa danh sách
                    </button>
                  )}
                </div>

                {measurePoints.length === 0 ? (
                  <div style={{
                    padding: '24px 16px',
                    textAlign: 'center',
                    background: 'rgba(255, 255, 255, 0.02)',
                    borderRadius: 12,
                    border: '1px dashed rgba(255, 255, 255, 0.12)',
                    color: '#64748b',
                    fontSize: 12,
                  }}>
                    Chưa có điểm nào. Hãy click chuột lên sàn 3D để bắt đầu đo!
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 300, overflowY: 'auto' }}>
                    {[...measurePoints].reverse().map((pt, idx) => {
                      const pointIndex = measurePoints.length - idx;
                      return (
                        <div
                          key={`${pt.x}-${pt.z}-${idx}`}
                          style={{
                            padding: '8px 12px',
                            borderRadius: 10,
                            background: idx === 0 ? 'rgba(56, 189, 248, 0.15)' : 'rgba(255, 255, 255, 0.04)',
                            border: idx === 0 ? '1px solid #38bdf8' : '1px solid rgba(255, 255, 255, 0.08)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span style={{
                              width: 22,
                              height: 22,
                              borderRadius: '50%',
                              background: idx === 0 ? '#0284c7' : '#334155',
                              color: '#ffffff',
                              fontSize: 11,
                              fontWeight: 700,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}>
                              {pointIndex}
                            </span>
                            <div>
                              <div style={{ fontSize: 13, fontWeight: 700, color: '#f8fafc' }}>
                                X: {pt.x} | Z: {pt.z}
                              </div>
                              <div style={{ fontSize: 10, color: '#94a3b8' }}>
                                {idx === 0 ? 'Vừa click mới nhất' : `Điểm thứ ${pointIndex}`}
                              </div>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(`{ x: ${pt.x}, z: ${pt.z} }`);
                              alert(`Đã copy: { x: ${pt.x}, z: ${pt.z} }`);
                            }}
                            style={{
                              padding: '5px 10px',
                              borderRadius: 6,
                              background: 'rgba(255, 255, 255, 0.08)',
                              color: '#cbd5e1',
                              border: '1px solid rgba(255, 255, 255, 0.15)',
                              fontSize: 11,
                              cursor: 'pointer',
                            }}
                          >
                            Copy
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'add' && (
              <form onSubmit={handleAddBeacon} style={styles.addForm}>
                <div style={{ fontSize: 13, fontWeight: 700, color: '#f8fafc', marginBottom: 4 }}>
                  ➕ Cấu Hình Mốc Phát Sóng Mới
                </div>
                <p style={{ fontSize: 11, color: '#94a3b8', margin: '0 0 12px' }}>
                  Gán thiết bị Beacon vào vị trí thực tế trên sàn nhà hoặc trần tầng {currentFloor}.
                </p>

                <div style={styles.formGroup}>
                  <label style={styles.formLabel}>Tên Mốc Vị Trí</label>
                  <input
                    type="text"
                    placeholder="VD: Cửa Phòng Cấp Cứu, Cụm Thang Máy..."
                    value={newBeaconName}
                    onChange={(e) => setNewBeaconName(e.target.value)}
                    style={styles.formInput}
                    required
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <div style={styles.formGroup}>
                    <label style={styles.formLabel}>Minor ID</label>
                    <input
                      type="number"
                      min="1"
                      max="65535"
                      placeholder="VD: 1, 2, 10..."
                      value={newBeaconMinor}
                      onChange={(e) => setNewBeaconMinor(e.target.value === '' ? '' : Number(e.target.value))}
                      style={styles.formInput}
                      required
                    />
                  </div>
                  <div style={styles.formGroup}>
                    <label style={styles.formLabel}>Tầng Đặt</label>
                    <select
                      value={newBeaconFloor}
                      onChange={(e) => setNewBeaconFloor(Number(e.target.value))}
                      style={styles.formSelect}
                    >
                      {floors.map((f) => (
                        <option key={f.id} value={f.id}>
                          Tầng {f.id} ({f.name})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <div style={styles.formGroup}>
                    <label style={styles.formLabel}>Tọa Độ X</label>
                    <input
                      type="number"
                      step="0.1"
                      value={newBeaconX}
                      onChange={(e) => setNewBeaconX(e.target.value === '' ? '' : Number(e.target.value))}
                      style={styles.formInput}
                      required
                    />
                  </div>
                  <div style={styles.formGroup}>
                    <label style={styles.formLabel}>Tọa Độ Z</label>
                    <input
                      type="number"
                      step="0.1"
                      value={newBeaconZ}
                      onChange={(e) => setNewBeaconZ(e.target.value === '' ? '' : Number(e.target.value))}
                      style={styles.formInput}
                      required
                    />
                  </div>
                </div>

                {/* Nút bấm trực tiếp lên bản đồ để lấy tọa độ */}
                <div style={{ marginBottom: 12 }}>
                  <button
                    type="button"
                    onClick={() => {
                      if (!adminMode) toggleAdminMode();
                      setIsPickingBeaconPoint(true);
                      if (isMobile) setMobileView('map');
                    }}
                    style={{
                      width: '100%',
                      padding: '10px 14px',
                      borderRadius: 10,
                      background: isPickingBeaconPoint
                        ? 'rgba(245, 158, 11, 0.25)'
                        : 'rgba(56, 189, 248, 0.15)',
                      border: isPickingBeaconPoint
                        ? '1px solid #f59e0b'
                        : '1px solid rgba(56, 189, 248, 0.4)',
                      color: isPickingBeaconPoint ? '#facc15' : '#38bdf8',
                      fontSize: 12,
                      fontWeight: 700,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 8,
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                    }}
                  >
                    <span>{isPickingBeaconPoint ? '⏳ Đang chờ click...' : '🎯 Chấm Trực Tiếp Trên Bản Đồ'}</span>
                  </button>
                  {isPickingBeaconPoint && (
                    <div style={{ fontSize: 11, color: '#facc15', marginTop: 4, textAlign: 'center' }}>
                      👉 Hãy click chuột vào bất kỳ vị trí nào trên bản đồ 3D để lấy tọa độ!
                    </div>
                  )}
                </div>

                <div style={styles.formGroup}>
                  <label style={styles.formLabel}>Gợi Ý Tọa Độ Theo Phòng</label>
                  <select
                    onChange={(e) => {
                      const r = rooms.find((rm) => rm.id === e.target.value);
                      if (r) {
                        setNewBeaconName(`Mốc — ${r.name}`);
                        setNewBeaconX(r.center.x);
                        setNewBeaconZ(r.center.z);
                      }
                    }}
                    style={styles.formSelect}
                  >
                    <option value="">-- Chọn phòng để lấy tọa độ tự động --</option>
                    {rooms
                      .filter((r) => r.floor === currentFloor)
                      .map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name} ({r.center.x}, {r.center.z})
                        </option>
                      ))}
                  </select>
                </div>

                <button type="submit" style={styles.btnSubmit}>
                  + Xác Nhận Thêm Mốc Beacon
                </button>
              </form>
            )}
          </div>
        </aside>

        <main style={{
          ...styles.mapContainer,
          display: isMobile && mobileView !== 'map' ? 'none' : 'block',
        }}>
          <MapCanvas />
          {/* Bảng công cụ vẽ phòng Room Builder trực tiếp trong Admin */}
          <RoomListManager />
        </main>
      </div>

      {/* Modal Xác Nhận Xóa Tầng */}
      {floorToDelete && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 99999999,
            background: 'rgba(0, 0, 0, 0.75)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
          }}
          onClick={() => setFloorToDelete(null)}
        >
          <div
            style={{
              background: '#0f172a',
              border: '1px solid rgba(239, 68, 68, 0.4)',
              borderRadius: 20,
              padding: 24,
              width: '100%',
              maxWidth: 440,
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5), 0 0 40px rgba(239, 68, 68, 0.15)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 22,
                  background: 'rgba(239, 68, 68, 0.15)',
                  border: '1px solid rgba(239, 68, 68, 0.3)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 20,
                  color: '#ef4444',
                }}
              >
                ⚠️
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: '#f8fafc' }}>
                  Xác Nhận Xóa Tầng
                </h3>
                <p style={{ margin: '2px 0 0 0', fontSize: 12, color: '#94a3b8' }}>
                  Hành động này không thể hoàn tác
                </p>
              </div>
            </div>

            <div
              style={{
                background: 'rgba(239, 68, 68, 0.08)',
                border: '1px solid rgba(239, 68, 68, 0.2)',
                borderRadius: 12,
                padding: '12px 14px',
                marginBottom: 20,
                fontSize: 12.5,
                lineHeight: 1.6,
                color: '#fca5a5',
              }}
            >
              Bạn có chắc chắn muốn xóa <strong>{floorToDelete.name}</strong>?
              <div style={{ marginTop: 6, color: '#cbd5e1', fontSize: 11.5 }}>
                • Tất cả các phòng thuộc tầng này ({rooms.filter((r) => r.floor === floorToDelete.id).length} phòng) sẽ bị xóa.<br />
                • Tất cả các Beacon thuộc tầng này ({beacons.filter((b) => b.floor === floorToDelete.id).length} beacon) sẽ bị gỡ bỏ.
              </div>
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <button
                type="button"
                onClick={() => {
                  removeFloor(floorToDelete.id);
                  setFloorToDelete(null);
                }}
                style={{
                  flex: 1,
                  padding: '12px',
                  borderRadius: 12,
                  background: '#ef4444',
                  color: '#ffffff',
                  border: 'none',
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                }}
              >
                🗑 Xóa Vĩnh Viễn
              </button>
              <button
                type="button"
                onClick={() => setFloorToDelete(null)}
                style={{
                  padding: '12px 20px',
                  borderRadius: 12,
                  background: 'rgba(255, 255, 255, 0.1)',
                  color: '#cbd5e1',
                  border: 'none',
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Hủy
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Drawer trượt từ phải sang — Thêm Tầng Mới */}
      {showAddFloorModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999999,
            background: 'rgba(0, 0, 0, 0.55)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            justifyContent: 'flex-end',
            animation: 'fadeIn 0.2s ease-out',
          }}
          onClick={() => setShowAddFloorModal(false)}
        >
          <div
            style={{
              width: '100%',
              maxWidth: 420,
              height: '100%',
              background: '#0f172a',
              borderLeft: '1px solid rgba(255, 255, 255, 0.14)',
              boxShadow: '-16px 0 48px rgba(0, 0, 0, 0.7)',
              padding: '24px 20px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 16,
              overflowY: 'auto',
              boxSizing: 'border-box',
              animation: 'slideInRight 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              {/* Header Drawer */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid rgba(255, 255, 255, 0.08)', paddingBottom: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{
                    width: 38,
                    height: 38,
                    borderRadius: 10,
                    background: 'rgba(2, 132, 199, 0.15)',
                    border: '1px solid rgba(2, 132, 199, 0.35)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 18,
                  }}>
                    🏢
                  </div>
                  <div>
                    <strong style={{ fontSize: 16, color: '#f8fafc', display: 'block' }}>Thêm Tầng Mới</strong>
                    <span style={{ fontSize: 11, color: '#64748b' }}>Cấu hình bản đồ tầng cho bệnh viện</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddFloorModal(false)}
                  style={{
                    background: 'rgba(255, 255, 255, 0.08)',
                    border: 'none',
                    borderRadius: '50%',
                    width: 32,
                    height: 32,
                    color: '#94a3b8',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 14,
                  }}
                >
                  ✕
                </button>
              </div>

              {/* Form Fields */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div>
                  <label style={{ fontSize: 11.5, fontWeight: 700, color: '#94a3b8', display: 'block', marginBottom: 6 }}>
                    SỐ TẦNG (FLOOR NUMBER)
                  </label>
                  <input
                    type="number"
                    value={newFloorNumber}
                    onChange={(e) => setNewFloorNumber(Number(e.target.value))}
                    style={styles.formInput}
                  />
                  <span style={{ fontSize: 10.5, color: '#64748b', marginTop: 4, display: 'block' }}>
                    Ví dụ: 0 là Trệt, 1 là Lầu 1, 2 là Lầu 2, 3 là Lầu 3...
                  </span>
                </div>

                <div>
                  <label style={{ fontSize: 11.5, fontWeight: 700, color: '#94a3b8', display: 'block', marginBottom: 6 }}>
                    TÊN TẦNG HIỂN THỊ
                  </label>
                  <input
                    type="text"
                    placeholder="Ví dụ: Tầng 3 — Khu Khám Bệnh & Chuyên Khoa..."
                    value={newFloorName}
                    onChange={(e) => setNewFloorName(e.target.value)}
                    style={styles.formInput}
                  />
                </div>

                <div>
                  <label style={{ fontSize: 11.5, fontWeight: 700, color: '#94a3b8', display: 'block', marginBottom: 6 }}>
                    HÌNH ẢNH SƠ ĐỒ / MẶT BẰNG 2D (TÙY CHỌN)
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        const reader = new FileReader();
                        reader.onload = (event) => {
                          setNewFloorImage(event.target?.result as string);
                        };
                        reader.readAsDataURL(file);
                      }
                    }}
                    style={{
                      fontSize: 12,
                      color: '#94a3b8',
                      padding: '8px 0',
                      cursor: 'pointer',
                      width: '100%',
                    }}
                  />
                  {newFloorImage && (
                    <div style={{ marginTop: 10, borderRadius: 12, overflow: 'hidden', border: '1px solid rgba(255,255,255,0.15)', height: 130 }}>
                      <img src={newFloorImage} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Actions Footer */}
            <div style={{ display: 'flex', gap: 10, borderTop: '1px solid rgba(255, 255, 255, 0.08)', paddingTop: 16 }}>
              <button
                type="button"
                onClick={() => {
                  if (floors.some((f) => f.id === newFloorNumber)) {
                    alert(`Tầng ${newFloorNumber} đã tồn tại! Vui lòng chọn số tầng khác.`);
                    return;
                  }
                  const newFloorObj = {
                    id: newFloorNumber,
                    name: newFloorName.trim() || `Tầng ${newFloorNumber}`,
                    planImageUrl: newFloorImage || undefined,
                    width: 40,
                    depth: 48.1,
                  };
                  addFloor(newFloorObj);
                  setShowAddFloorModal(false);
                }}
                style={{
                  flex: 1,
                  padding: '13px',
                  borderRadius: 12,
                  background: '#0284c7',
                  color: '#ffffff',
                  border: 'none',
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: 'pointer',
                  boxShadow: '0 4px 14px rgba(2, 132, 199, 0.35)',
                }}
              >
                ✓ Tạo Tầng Mới
              </button>
              <button
                type="button"
                onClick={() => setShowAddFloorModal(false)}
                style={{
                  padding: '13px 20px',
                  borderRadius: 12,
                  background: 'rgba(255, 255, 255, 0.08)',
                  color: '#cbd5e1',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Hủy
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  shell: {
    width: '100vw',
    height: '100vh',
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: '#090d16',
    overflow: 'hidden',
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    color: '#f8fafc',
  },
  topNav: {
    height: 60,
    background: 'rgba(15, 23, 42, 0.95)',
    backdropFilter: 'blur(20px)',
    borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '0 24px',
    zIndex: 1000,
    flexShrink: 0,
  },
  logoBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    background: '#ffffff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.3)',
  },
  appName: {
    fontSize: 16,
    fontWeight: 800,
    color: '#ffffff',
    letterSpacing: '0.2px',
  },
  adminPill: {
    fontSize: 10,
    fontWeight: 800,
    background: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
    color: '#ffffff',
    padding: '2px 8px',
    borderRadius: 6,
    letterSpacing: '0.5px',
  },
  hospitalText: {
    fontSize: 11,
    color: '#94a3b8',
  },
  statusChips: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    background: 'rgba(0, 0, 0, 0.35)',
    padding: '6px 16px',
    borderRadius: 20,
    border: '1px solid rgba(255, 255, 255, 0.06)',
  },
  chipItem: {
    fontSize: 12,
    display: 'flex',
    alignItems: 'center',
    gap: 6,
  },
  chipDivider: {
    width: 1,
    height: 14,
    background: 'rgba(255, 255, 255, 0.1)',
  },
  exitBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    padding: '8px 16px',
    borderRadius: 12,
    background: '#ef4444',
    color: '#ffffff',
    border: 'none',
    boxShadow: 'none',
    fontSize: 12,
    fontWeight: 700,
    cursor: 'pointer',
    transition: 'opacity 0.15s ease',
  },
  mainLayout: {
    flex: 1,
    display: 'flex',
    position: 'relative',
    overflow: 'hidden',
  },
  sidebar: {
    width: 440,
    height: '100%',
    background: 'rgba(15, 23, 42, 0.92)',
    backdropFilter: 'blur(28px)',
    borderRight: '1px solid rgba(255, 255, 255, 0.08)',
    display: 'flex',
    flexDirection: 'column',
    zIndex: 50,
    flexShrink: 0,
  },
  floorTabs: {
    display: 'flex',
    padding: '12px 14px 6px',
    gap: 6,
    borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
  },
  floorBtn: {
    flex: 1,
    padding: '8px 0',
    background: 'transparent',
    border: 'none',
    color: '#94a3b8',
    fontSize: 12,
    fontWeight: 600,
    borderRadius: 10,
    cursor: 'pointer',
    transition: 'all 0.2s',
  },
  floorBtnActive: {
    background: '#3b82f6',
    color: '#ffffff',
    boxShadow: '0 2px 8px rgba(59, 130, 246, 0.4)',
  },
  subTabs: {
    display: 'flex',
    padding: '8px 14px',
    gap: 6,
    background: 'rgba(0, 0, 0, 0.2)',
    borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
  },
  subTabBtn: {
    flex: 1,
    padding: '7px 4px',
    background: 'transparent',
    border: 'none',
    color: '#94a3b8',
    fontSize: 11,
    fontWeight: 700,
    borderRadius: 8,
    cursor: 'pointer',
  },
  subTabBtnActive: {
    background: 'rgba(255, 255, 255, 0.08)',
    color: '#38bdf8',
  },
  tabContent: {
    flex: 1,
    overflowY: 'auto',
    padding: 14,
  },
  searchInput: {
    width: '100%',
    padding: '9px 12px',
    background: 'rgba(255, 255, 255, 0.05)',
    border: '1px solid rgba(255, 255, 255, 0.1)',
    borderRadius: 10,
    color: '#ffffff',
    fontSize: 12,
    outline: 'none',
    boxSizing: 'border-box',
    marginBottom: 4,
  },
  emptyCard: {
    padding: 20,
    textAlign: 'center',
    fontSize: 12,
    color: '#64748b',
    background: 'rgba(255, 255, 255, 0.02)',
    borderRadius: 12,
    border: '1px dashed rgba(255, 255, 255, 0.1)',
  },
  beaconCard: {
    padding: 12,
    borderRadius: 14,
    border: '1px solid rgba(255, 255, 255, 0.08)',
    display: 'flex',
    flexDirection: 'column',
    gap: 6,
    transition: 'all 0.2s',
  },
  minorTag: {
    padding: '2px 6px',
    borderRadius: 6,
    background: 'rgba(56, 189, 248, 0.15)',
    color: '#38bdf8',
    fontSize: 10,
    fontWeight: 800,
    border: '1px solid rgba(56, 189, 248, 0.3)',
  },
  beaconName: {
    fontSize: 13,
    fontWeight: 700,
    color: '#f8fafc',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    maxWidth: 220,
  },
  liveTag: {
    fontSize: 9,
    fontWeight: 800,
    color: '#10b981',
    background: 'rgba(16, 185, 129, 0.2)',
    padding: '2px 6px',
    borderRadius: 6,
    border: '1px solid rgba(16, 185, 129, 0.4)',
  },
  beaconMetaRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
  },
  coordText: {
    fontSize: 11,
    color: '#93c5fd',
  },
  beaconActions: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
    paddingTop: 6,
    borderTop: '1px solid rgba(255, 255, 255, 0.04)',
  },
  btnTrigger: {
    padding: '5px 10px',
    borderRadius: 8,
    background: 'rgba(255, 255, 255, 0.06)',
    border: '1px solid rgba(255, 255, 255, 0.1)',
    color: '#cbd5e1',
    fontSize: 11,
    fontWeight: 600,
    cursor: 'pointer',
  },
  btnIconEdit: {
    padding: '5px 8px',
    borderRadius: 8,
    background: 'rgba(56, 189, 248, 0.12)',
    border: '1px solid rgba(56, 189, 248, 0.3)',
    color: '#38bdf8',
    fontSize: 11,
    cursor: 'pointer',
  },
  btnIconDelete: {
    padding: '5px 8px',
    borderRadius: 8,
    background: 'rgba(239, 68, 68, 0.12)',
    border: '1px solid rgba(239, 68, 68, 0.3)',
    color: '#f87171',
    fontSize: 11,
    cursor: 'pointer',
  },
  editCard: {
    padding: 12,
    borderRadius: 14,
    background: 'rgba(234, 179, 8, 0.1)',
    border: '1px solid rgba(234, 179, 8, 0.3)',
  },
  editInput: {
    width: '100%',
    padding: '6px 8px',
    background: '#1e293b',
    border: '1px solid rgba(255, 255, 255, 0.15)',
    borderRadius: 8,
    color: '#ffffff',
    fontSize: 11,
    outline: 'none',
    boxSizing: 'border-box',
  },
  btnSave: {
    flex: 1,
    padding: '6px',
    background: '#10b981',
    border: 'none',
    borderRadius: 8,
    color: '#ffffff',
    fontSize: 11,
    fontWeight: 700,
    cursor: 'pointer',
  },
  btnCancel: {
    padding: '6px 12px',
    background: 'rgba(255, 255, 255, 0.1)',
    border: 'none',
    borderRadius: 8,
    color: '#94a3b8',
    fontSize: 11,
    cursor: 'pointer',
  },
  addForm: {
    display: 'flex',
    flexDirection: 'column',
    gap: 10,
  },
  formGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: 4,
  },
  formLabel: {
    fontSize: 10,
    fontWeight: 700,
    color: '#94a3b8',
    textTransform: 'uppercase',
  },
  formInput: {
    width: '100%',
    boxSizing: 'border-box',
    padding: '9px 12px',
    background: 'rgba(255, 255, 255, 0.05)',
    border: '1px solid rgba(255, 255, 255, 0.12)',
    borderRadius: 10,
    color: '#ffffff',
    fontSize: 13,
    outline: 'none',
  },
  formSelect: {
    width: '100%',
    boxSizing: 'border-box',
    padding: '9px 12px',
    background: '#1e293b',
    border: '1px solid rgba(255, 255, 255, 0.12)',
    borderRadius: 10,
    color: '#ffffff',
    fontSize: 12,
    outline: 'none',
  },
  btnSubmit: {
    padding: '11px',
    background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
    border: 'none',
    borderRadius: 12,
    color: '#ffffff',
    fontSize: 13,
    fontWeight: 700,
    cursor: 'pointer',
    marginTop: 6,
    boxShadow: '0 4px 14px rgba(37, 99, 235, 0.4)',
  },
  hardwareCard: {
    padding: 12,
    borderRadius: 14,
    background: 'rgba(255, 255, 255, 0.03)',
    border: '1px solid rgba(255, 255, 255, 0.06)',
  },
  btnUsb: {
    width: '100%',
    padding: '9px',
    background: 'rgba(234, 179, 8, 0.16)',
    color: '#facc15',
    border: '1px solid rgba(234, 179, 8, 0.4)',
    borderRadius: 10,
    fontSize: 12,
    fontWeight: 700,
    cursor: 'pointer',
  },
  btnBle: {
    width: '100%',
    padding: '9px',
    background: 'rgba(56, 189, 248, 0.16)',
    color: '#38bdf8',
    border: '1px solid rgba(56, 189, 248, 0.4)',
    borderRadius: 10,
    fontSize: 12,
    fontWeight: 700,
    cursor: 'pointer',
  },
  btnBleActive: {
    width: '100%',
    padding: '9px',
    background: 'rgba(16, 185, 129, 0.25)',
    color: '#34d399',
    border: '1px solid #10b981',
    borderRadius: 10,
    fontSize: 12,
    fontWeight: 700,
    cursor: 'pointer',
  },
  btnToggle3D: {
    padding: '6px 12px',
    background: 'rgba(255, 255, 255, 0.08)',
    border: '1px solid rgba(255, 255, 255, 0.12)',
    borderRadius: 8,
    color: '#cbd5e1',
    fontSize: 11,
    cursor: 'pointer',
  },
  statusBox: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    padding: '10px 12px',
    background: 'rgba(56, 189, 248, 0.1)',
    border: '1px solid rgba(56, 189, 248, 0.25)',
    borderRadius: 10,
    color: '#38bdf8',
    fontSize: 12,
  },
  livePulse: {
    width: 6,
    height: 6,
    borderRadius: '50%',
    background: '#38bdf8',
    boxShadow: '0 0 8px #38bdf8',
  },
  mapContainer: {
    flex: 1,
    height: '100%',
    position: 'relative',
  },
  mapFloatingTip: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    background: 'rgba(15, 23, 42, 0.88)',
    backdropFilter: 'blur(16px)',
    border: '1px solid rgba(255, 255, 255, 0.12)',
    borderRadius: 14,
    padding: '8px 14px',
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    fontSize: 12,
    color: '#cbd5e1',
    pointerEvents: 'none',
    boxShadow: '0 8px 24px rgba(0, 0, 0, 0.4)',
  },
};
