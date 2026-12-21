import React, { useState } from "react";
import { createPortal } from "react-dom";
import {
  ButtonMorph,
  FadeUp,
  StickyActionBar,
  type ButtonMorphState,
} from "../../components/motion";
import { useMediaQuery } from "../components/adminHooks";
import {
  ADMIN_LIST_SELECT_CLASS,
  ADMIN_LIST_TOOLBAR_ACTIONS_CLASS,
  ADMIN_LIST_TOOLBAR_ROW_CLASS,
  AdminListSearchField,
} from "../components/AdminListSearchField";
import { AdminModalCloseButton } from "../../components/AdminModalCloseButton";
import {
  ADMIN_MODAL_HEADER_ROW_CLASS,
  ADMIN_MODAL_OVERLAY_CLASS,
  ADMIN_MODAL_PANEL_NARROW_CLASS,
} from "../../components/adminModalLayout";

const DESKTOP_QUERY = "(min-width: 1024px)";

interface User {
  id: number;
  name: string;
  email: string;
  phone: string;
  address: string;
  registeredAt: string;
  lastLogin: string;
  status: "active" | "inactive" | "banned";
  totalOrders: number;
  totalSpent: number;
  preferredCategories: string[];
}

/**
 * Users Management Page
 * Allows admin to view, edit, and manage customer accounts
 */
const UsersPage: React.FC = () => {
  const [users, setUsers] = useState<User[]>([
    {
      id: 1,
      name: "John Smith",
      email: "john.smith@email.com",
      phone: "+1 (555) 123-4567",
      address: "123 Main St, Tokyo, Japan",
      registeredAt: "2024-01-15",
      lastLogin: "2024-01-20",
      status: "active",
      totalOrders: 12,
      totalSpent: 45600,
      preferredCategories: ["Rare Cards", "Booster Packs"],
    },
    {
      id: 2,
      name: "Sarah Johnson",
      email: "sarah.j@email.com",
      phone: "+1 (555) 987-6543",
      address: "456 Oak Ave, Osaka, Japan",
      registeredAt: "2024-01-10",
      lastLogin: "2024-01-19",
      status: "active",
      totalOrders: 8,
      totalSpent: 23400,
      preferredCategories: ["Accessories", "Supplies"],
    },
    {
      id: 3,
      name: "Mike Chen",
      email: "mike.chen@email.com",
      phone: "+1 (555) 456-7890",
      address: "789 Pine Rd, Kyoto, Japan",
      registeredAt: "2023-12-20",
      lastLogin: "2024-01-18",
      status: "inactive",
      totalOrders: 25,
      totalSpent: 78900,
      preferredCategories: ["Rare Cards", "Services"],
    },
    {
      id: 4,
      name: "Emma Wilson",
      email: "emma.w@email.com",
      phone: "+1 (555) 321-0987",
      address: "321 Cedar St, Nagoya, Japan",
      registeredAt: "2024-01-05",
      lastLogin: "2024-01-12",
      status: "banned",
      totalOrders: 3,
      totalSpent: 5600,
      preferredCategories: ["Booster Packs"],
    },
  ]);

  const [showModal, setShowModal] = useState<boolean>(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const isDesktopUp = useMediaQuery(DESKTOP_QUERY);

  const statuses = ["All", "Active", "Inactive", "Banned"];

  const openEmailAll = (): void => {
    window.open("mailto:", "_blank");
  };

  const filteredUsers = users.filter(user => {
    const matchesSearch = user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         user.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "all" || user.status === statusFilter.toLowerCase();
    return matchesSearch && matchesStatus;
  });

  const handleEditUser = (user: User) => {
    setEditingUser(user);
    setShowModal(true);
  };

  const handleChangeStatus = (id: number, newStatus: "active" | "inactive" | "banned") => {
    setUsers(users.map(user =>
      user.id === id
        ? { ...user, status: newStatus }
        : user
    ));
  };

  const handleSaveUser = (formData: Partial<User>) => {
    if (editingUser) {
      setUsers(users.map(user =>
        user.id === editingUser.id
          ? { ...user, ...formData }
          : user
      ));
    }
    setShowModal(false);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "bg-green-100 text-green-800";
      case "inactive":
        return "bg-yellow-100 text-yellow-800";
      case "banned":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const totalUsers = users.length;
  const activeUsers = users.filter(u => u.status === "active").length;
  const totalRevenue = users.reduce((sum, user) => sum + user.totalSpent, 0);
  const avgOrderValue = totalRevenue / users.reduce((sum, user) => sum + user.totalOrders, 0);

  return (
    <div className="space-y-6">
      {/* Header Actions */}
      <div className={ADMIN_LIST_TOOLBAR_ROW_CLASS}>
        <AdminListSearchField
          placeholder="Search users..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />

        <div className={ADMIN_LIST_TOOLBAR_ACTIONS_CLASS}>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className={ADMIN_LIST_SELECT_CLASS}
          >
            <option value="all">All Status</option>
            {statuses.slice(1).map(status => (
              <option key={status} value={status.toLowerCase()}>{status}</option>
            ))}
          </select>

          <button
            type="button"
            onClick={openEmailAll}
            className="cy-press hidden min-h-touch w-full items-center justify-center gap-2 rounded-lg bg-[#7D78A3] px-4 text-white transition-colors duration-200 hover:bg-[#A29CBB] lg:inline-flex lg:w-auto"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
            <span>Email All</span>
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-blue-100">
              <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Users</p>
              <p className="text-2xl font-bold text-gray-900">{totalUsers}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-green-100">
              <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Active Users</p>
              <p className="text-2xl font-bold text-gray-900">{activeUsers}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-yellow-100">
              <svg className="w-6 h-6 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Revenue</p>
              <p className="text-2xl font-bold text-gray-900">
                BND ${totalRevenue.toLocaleString()}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-purple-100">
              <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Avg Order Value</p>
              <p className="text-2xl font-bold text-gray-900">
                BND ${Math.round(avgOrderValue).toLocaleString()}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <div className="px-4 py-4 md:px-6 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">
            Customer Accounts ({filteredUsers.length})
          </h3>
        </div>

        <ul className="divide-y divide-gray-200 md:hidden">
          {filteredUsers.map((user) => (
            <li key={user.id} className="space-y-3 px-4 py-4">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#7D78A3]">
                  <span className="text-sm font-medium text-white">
                    {user.name.split(" ").map((n) => n[0]).join("")}
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-gray-900">{user.name}</p>
                  <p className="truncate text-sm text-gray-600">{user.email}</p>
                  <p className="text-xs text-gray-500">{user.phone}</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 text-sm text-gray-700">
                <span>{user.totalOrders} orders</span>
                <span aria-hidden="true">·</span>
                <span>BND ${user.totalSpent.toLocaleString()}</span>
              </div>
              <select
                value={user.status}
                onChange={(e) =>
                  handleChangeStatus(user.id, e.target.value as "active" | "inactive" | "banned")
                }
                className={`min-h-touch w-full rounded-lg border-0 px-2.5 py-2 text-sm font-medium focus:ring-2 focus:ring-[#7D78A3] ${getStatusColor(user.status)}`}
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="banned">Banned</option>
              </select>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => handleEditUser(user)}
                  className="cy-press inline-flex min-h-touch flex-1 items-center justify-center rounded-lg border border-gray-300 text-sm font-medium text-[#7D78A3]"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => window.open(`mailto:${user.email}`, "_blank")}
                  className="cy-press inline-flex min-h-touch flex-1 items-center justify-center rounded-lg border border-gray-300 text-sm font-medium text-blue-700"
                >
                  Email
                </button>
              </div>
            </li>
          ))}
        </ul>

        <div className="hidden md:block overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Customer
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Contact
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Orders
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Total Spent
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredUsers.map((user) => (
                <tr key={user.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <div className="flex items-center">
                      <div className="flex-shrink-0 h-10 w-10">
                        <div className="h-10 w-10 rounded-full bg-[#7D78A3] flex items-center justify-center">
                          <span className="text-sm font-medium text-white">
                            {user.name.split(" ").map(n => n[0]).join("")}
                          </span>
                        </div>
                      </div>
                      <div className="ml-4">
                        <div className="text-sm font-medium text-gray-900">{user.name}</div>
                        <div className="text-sm text-gray-500">
                          Registered: {new Date(user.registeredAt).toLocaleDateString()}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="text-sm text-gray-900">{user.email}</div>
                    <div className="text-sm text-gray-500">{user.phone}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="text-sm text-gray-900">{user.totalOrders} orders</div>
                    <div className="text-sm text-gray-500">
                      Last: {new Date(user.lastLogin).toLocaleDateString()}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-900">
                    BND ${user.totalSpent.toLocaleString()}
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={user.status}
                      onChange={(e) => handleChangeStatus(user.id, e.target.value as "active" | "inactive" | "banned")}
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border-0 focus:ring-2 focus:ring-[#7D78A3] ${getStatusColor(user.status)}`}
                    >
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                      <option value="banned">Banned</option>
                    </select>
                  </td>
                  <td className="px-4 py-3 text-sm font-medium space-x-2">
                    <button
                      type="button"
                      onClick={() => handleEditUser(user)}
                      className="cy-press inline-flex min-h-touch items-center text-[#7D78A3] hover:text-[#A29CBB] transition-colors duration-200"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => window.open(`mailto:${user.email}`, "_blank")}
                      className="cy-press inline-flex min-h-touch items-center text-blue-600 hover:text-blue-900 transition-colors duration-200"
                    >
                      Email
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit User Modal */}
      {showModal && editingUser && (
        <UserModal
          user={editingUser}
          onSave={handleSaveUser}
          onClose={() => setShowModal(false)}
        />
      )}

      {!isDesktopUp ? (
        <StickyActionBar>
          <button
            type="button"
            onClick={openEmailAll}
            className="cy-press flex min-h-touch w-full items-center justify-center gap-2 rounded-lg bg-[#7D78A3] px-4 text-base font-semibold text-white hover:bg-[#5f5a86]"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
            Email All
          </button>
        </StickyActionBar>
      ) : null}
    </div>
  );
};

interface UserModalProps {
  user: User;
  onSave: (data: Partial<User>) => void;
  onClose: () => void;
}

const UserModal: React.FC<UserModalProps> = ({ user, onSave, onClose }) => {
  const [formData, setFormData] = useState({
    name: user.name,
    email: user.email,
    phone: user.phone,
    address: user.address,
    status: user.status,
  });
  const [saveState, setSaveState] = useState<ButtonMorphState>("idle");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (saveState !== "idle") {
      return;
    }
    setSaveState("busy");
    onSave(formData);
    setSaveState("success");
  };

  return createPortal(
    <div className={ADMIN_MODAL_OVERLAY_CLASS}>
      <div className={ADMIN_MODAL_PANEL_NARROW_CLASS}>
        <div className="px-4 py-4 md:px-6 border-b border-gray-200">
          <div className={ADMIN_MODAL_HEADER_ROW_CLASS}>
            <h3 className="text-lg font-medium text-gray-900 min-w-0 flex-1">
              Edit User: {user.name}
            </h3>
            <AdminModalCloseButton onClose={onClose} variant="onWhite" />
          </div>
        </div>

        <FadeUp>
        <form onSubmit={handleSubmit} className="p-4 md:p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Full Name
            </label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-3 py-2 text-base md:text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#7D78A3] focus:border-transparent min-h-touch"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email Address
            </label>
            <input
              type="email"
              required
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="w-full px-3 py-2 text-base md:text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#7D78A3] focus:border-transparent min-h-touch"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Phone Number
            </label>
            <input
              type="tel"
              required
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              className="w-full px-3 py-2 text-base md:text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#7D78A3] focus:border-transparent min-h-touch"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Address
            </label>
            <textarea
              required
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              rows={3}
              className="w-full px-3 py-2 text-base md:text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#7D78A3] focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Account Status
            </label>
            <select
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value as "active" | "inactive" | "banned" })}
              className="w-full px-3 py-2 text-base md:text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#7D78A3] focus:border-transparent min-h-touch"
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="banned">Banned</option>
            </select>
          </div>

          <div className="flex flex-col-reverse gap-3 pt-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="cy-press inline-flex min-h-touch items-center justify-center px-4 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors duration-200"
            >
              Cancel
            </button>
            <ButtonMorph
              type="submit"
              state={saveState}
              idleLabel="Update user"
              busyLabel="Saving"
              successLabel="Saved"
              onClick={() => undefined}
              onSettled={onClose}
              className="inline-flex min-h-touch items-center justify-center rounded-lg bg-[#7D78A3] px-5 text-sm font-semibold text-white hover:bg-[#A29CBB]"
            />
          </div>
        </form>
        </FadeUp>
      </div>
    </div>,
    document.body
  );
};

export default UsersPage;
