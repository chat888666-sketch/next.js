"use client"

import type React from "react"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { supabase } from "@/lib/supabase"

export default function DashboardPage() {
  const router = useRouter()
  const [currentUser, setCurrentUser] = useState<any>(null)
  const [currentSection, setCurrentSection] = useState("dashboard")
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [announcements, setAnnouncements] = useState<any[]>([])
  const [currentSlide, setCurrentSlide] = useState(0)
  const [aiChatOpen, setAiChatOpen] = useState(false)
  const [aiTab, setAiTab] = useState("functions")
  const [aiMessages, setAiMessages] = useState<Array<{ type: "user" | "bot"; text: string }>>([
    { type: "bot", text: "您好！我是社區 AI 助理。請問有什麼可以幫助您的嗎？" },
  ])
  const [aiInput, setAiInput] = useState("")

  const [votes, setVotes] = useState<any[]>([])
  const [votedPolls, setVotedPolls] = useState<Set<string>>(new Set())
  const [maintenance, setMaintenance] = useState<any[]>([])
  const [packages, setPackages] = useState<any[]>([])
  const [visitors, setVisitors] = useState<any[]>([])
  const [meetings, setMeetings] = useState<any[]>([])
  const [finances, setFinances] = useState<any[]>([])
  const [emergencies, setEmergencies] = useState<any[]>([])

  // Form states
  const [profileForm, setProfileForm] = useState({
    name: "",
    unit: "",
    phone: "",
    email: "",
    password: "",
  })
  const [maintenanceForm, setMaintenanceForm] = useState({
    type: "水電",
    location: "",
    description: "",
    image: null as File | null,
  })

  useEffect(() => {
    initAuth()
  }, [])

  useEffect(() => {
    if (currentSection === "dashboard" && announcements.length > 0) {
      const interval = setInterval(() => {
        setCurrentSlide((prev) => (prev + 1) % announcements.length)
      }, 5000)
      return () => clearInterval(interval)
    }
  }, [currentSection, announcements.length])

  useEffect(() => {
    if (currentUser) {
      loadSectionData()
    }
  }, [currentSection, currentUser])

  const initAuth = async () => {
    const storedUser = localStorage.getItem("currentUser")
    if (!storedUser) {
      router.push("/auth")
      return
    }
    try {
      const user = JSON.parse(storedUser)

      const { data: userData, error } = await supabase.from("profiles").select("*").eq("id", user.id).single()

      if (error) throw error

      const updatedUser = userData || user
      setCurrentUser(updatedUser)
      setProfileForm({
        name: updatedUser.name || "",
        unit: updatedUser.room || "", // Map 'room' from database to 'unit' in form
        phone: updatedUser.phone || "",
        email: updatedUser.email || "",
        password: "",
      })
      await loadAnnouncements()
    } catch (e) {
      console.error(e)
      localStorage.removeItem("currentUser")
      router.push("/auth")
    }
  }

  const loadAnnouncements = async () => {
    const { data } = await supabase.from("announcements").select("*").order("created_at", { ascending: false })
    if (data) {
      setAnnouncements(data)
    }
  }

  const loadSectionData = async () => {
    switch (currentSection) {
      case "voting":
        const { data: votesData } = await supabase.from("votes").select("*")
        if (votesData) setVotes(votesData)

        // Check which votes the current user has already participated in
        if (currentUser?.id) {
          const { data: userVotes } = await supabase
            .from("vote_records")
            .select("vote_id")
            .eq("user_id", currentUser.id)

          if (userVotes) {
            const votedIds = new Set(userVotes.map((v) => v.vote_id))
            setVotedPolls(votedIds)
          }
        }
        break
      case "maintenance":
        const { data: maintenanceData } = await supabase
          .from("maintenance")
          .select("*")
          .eq("created_by", currentUser?.id)
          .order("created_at", { ascending: false })
        if (maintenanceData) setMaintenance(maintenanceData)
        break
      case "packages":
        const { data: packagesData } = await supabase
          .from("packages")
          .select("*")
          .eq("recipient_room", currentUser?.room)
          .order("arrived_at", { ascending: false })
        if (packagesData) setPackages(packagesData)
        break
      case "visitors":
        const { data: visitorsData } = await supabase
          .from("visitors")
          .select("*")
          .eq("room", currentUser?.room)
          .order("in", { ascending: false })
        if (visitorsData) setVisitors(visitorsData)
        break
      case "meetings":
        const { data: meetingsData } = await supabase.from("meetings").select("*").order("time", { ascending: false })
        if (meetingsData) setMeetings(meetingsData)
        break
      case "finance":
        const { data: financesData } = await supabase
          .from("fees")
          .select("*")
          .eq("room", currentUser?.room)
          .order("due", { ascending: false })
        if (financesData) setFinances(financesData)
        break
    }
  }

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen)
    if (!sidebarOpen) {
      document.body.style.overflow = "hidden"
    } else {
      document.body.style.overflow = ""
    }
  }

  const switchSection = (section: string) => {
    setCurrentSection(section)
    if (window.innerWidth <= 768) {
      setSidebarOpen(false)
      document.body.style.overflow = ""
    }
  }

  const confirmEmergency = (type: string, note: string) => {
    if (confirm(`確定要送出「${type}」事件嗎？`)) {
      triggerEmergency(type, note)
    }
  }

  const triggerEmergency = async (type: string, note: string) => {
    if (!currentUser) {
      alert("尚未登入")
      return
    }
    try {
      const { error } = await supabase.from("emergencies").insert([
        {
          type: type,
          note: note,
          by: currentUser.name || "未知",
        },
      ])

      if (error) throw error
      alert(`已送出緊急事件：${type}\n系統已通知管理員和相關單位。`)
    } catch (e: any) {
      console.error(e)
      alert("送出失敗：" + e.message)
    }
  }

  const logout = () => {
    localStorage.removeItem("currentUser")
    router.push("/")
  }

  const sendAIMessage = () => {
    if (!aiInput.trim()) return

    setAiMessages([...aiMessages, { type: "user", text: aiInput }])

    setTimeout(() => {
      const response = getAIResponse(aiInput)
      setAiMessages((prev) => [...prev, { type: "bot", text: response }])
    }, 500)

    setAiInput("")
  }

  const getAIResponse = (message: string) => {
    const msg = message.toLowerCase()

    if (msg.includes("公告")) {
      return "您可以在「公告」頁面查看最新公告。公告會以輪播方式顯示在首頁。"
    }
    if (msg.includes("投票")) {
      return "您可以在「投票」頁面查看所有投票並參與投票。每個投票都會顯示即時統計結果。"
    }
    if (msg.includes("維修") || msg.includes("報修")) {
      return "您可以在「設備/維護」頁面提交維修申請，包括設備名稱、問題描述和照片。提交後可以在「我的維修申請」中查看處理狀態。"
    }
    if (msg.includes("包裹") || msg.includes("快遞")) {
      return "您可以在「我的包裹」頁面查看包裹領取狀況，包括快遞公司、追蹤號碼和到達時間。"
    }
    if (msg.includes("管理費") || msg.includes("繳費")) {
      return "您可以在「管理費/收支」頁面查看繳費狀況。如有問題請聯繫管委會。"
    }
    if (msg.includes("個人") || msg.includes("資料") || msg.includes("密碼")) {
      return "您可以在「個人資料」頁面修改姓名、房號、電話、Email 和密碼。"
    }

    return "抱歉,我還在學習中。您可以詢問關於公告、維修、繳費、包裹等問題，或使用「常用功能」快速導航。"
  }

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault()

    try {
      const { error } = await supabase
        .from("profiles")
        .update({
          name: profileForm.name,
          room: profileForm.unit,
          phone: profileForm.phone,
          email: profileForm.email,
          ...(profileForm.password && { password: profileForm.password }),
        })
        .eq("id", currentUser.id)

      if (error) throw error

      const updatedUser = {
        ...currentUser,
        name: profileForm.name,
        room: profileForm.unit,
        phone: profileForm.phone,
        email: profileForm.email,
      }

      localStorage.setItem("currentUser", JSON.stringify(updatedUser))
      setCurrentUser(updatedUser)
      alert("個人資料已更新！")
    } catch (e: any) {
      console.error(e)
      alert("更新失敗：" + e.message)
    }
  }

  const handleMaintenanceSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    try {
      const { data, error } = await supabase
        .from("maintenance")
        .insert([
          {
            equipment: maintenanceForm.type,
            item: maintenanceForm.location,
            description: maintenanceForm.description,
            status: "open",
            reported_by: currentUser?.name || "未知",
            created_by: currentUser?.id,
          },
        ])
        .select()

      if (error) throw error

      alert("維修申請已提交！")
      setMaintenanceForm({
        type: "水電",
        location: "",
        description: "",
        image: null,
      })
      await loadSectionData()
    } catch (e: any) {
      console.error(e)
      alert("提交失敗：" + e.message)
    }
  }

  const handleVote = async (voteId: string, optionIndex: number) => {
    if (!currentUser || !currentUser.id) {
      alert("請先登入")
      return
    }

    if (votedPolls.has(voteId)) {
      alert("您已經投過票了")
      return
    }

    try {
      const vote = votes.find((v) => v.id === voteId)
      if (!vote) return

      const options = Array.isArray(vote.options) ? vote.options : JSON.parse(vote.options || "[]")
      const selectedOption = options[optionIndex]

      const { error } = await supabase.from("vote_records").insert([
        {
          vote_id: voteId,
          user_id: currentUser.id,
          user_name: currentUser.name || "未知",
          option_selected: selectedOption,
        },
      ])

      if (error) {
        if (error.code === "23505") {
          alert("您已經投過票了")
          // Add to voted polls set
          setVotedPolls((prev) => new Set(prev).add(voteId))
          return
        }
        throw error
      }

      alert("投票成功！")
      setVotedPolls((prev) => new Set(prev).add(voteId))
      await loadSectionData()
    } catch (e: any) {
      console.error(e)
      alert("投票失敗：" + e.message)
    }
  }

  const sectionTitles: Record<string, string> = {
    dashboard: "首頁",
    profile: "個人資料",
    packages: "我的包裹",
    voting: "社區投票",
    maintenance: "設備/維護",
    finance: "管理費/收支",
    visitors: "訪客紀錄",
    meetings: "會議/活動",
    emergencies: "緊急事件",
  }

  const navItems = [
    { id: "dashboard", icon: "dashboard", label: "首頁" },
    { id: "profile", icon: "person", label: "個人資料" },
    { id: "packages", icon: "inventory_2", label: "我的包裹" },
    { id: "voting", icon: "how_to_vote", label: "社區投票" },
    { id: "maintenance", icon: "build", label: "設備/維護" },
    { id: "finance", icon: "account_balance", label: "管理費/收支" },
    { id: "visitors", icon: "how_to_reg", label: "訪客紀錄" },
    { id: "meetings", icon: "event", label: "會議/活動" },
    { id: "emergencies", icon: "emergency", label: "緊急事件" },
  ]

  const isAdmin = currentUser?.role === "admin" || currentUser?.role === "committee"

  return (
    <div className="h-screen flex overflow-hidden bg-gradient-to-br from-[#1a1a1a] to-[#2d2d2d]">
      {/* Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[99] lg:hidden" onClick={toggleSidebar} />
      )}

      {/* Sidebar */}
      <nav
        className={`fixed lg:static top-0 left-0 h-screen w-[280px] bg-[rgba(45,45,45,0.95)] backdrop-blur-lg border-r-2 border-[#ffd700] overflow-y-auto overflow-x-hidden p-8 transition-transform duration-300 z-[100] ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="pb-6 border-b border-[rgba(255,215,0,0.3)] mb-6">
          <div className="text-[#ffd700] font-bold text-xl mb-3">社區管理系統</div>
          <div className="flex gap-3 items-center">
            <div className="w-10 h-10 rounded-full bg-[#ffd700] text-[#222] flex items-center justify-center font-extrabold">
              {currentUser?.name?.charAt(0).toUpperCase() || "U"}
            </div>
            <div>
              <div className="text-white">{currentUser?.name || "載入中..."}</div>
              <div className="text-[#b0b0b0] text-sm">
                {currentUser?.role === "resident"
                  ? "住戶"
                  : currentUser?.role === "committee"
                    ? "委員會"
                    : currentUser?.role === "vendor"
                      ? "廠商"
                      : currentUser?.role === "admin"
                        ? "管理員"
                        : "住戶"}
              </div>
            </div>
          </div>
        </div>

        <ul className="space-y-1">
          {navItems.map((item) => (
            <li key={item.id}>
              <button
                onClick={() => switchSection(item.id)}
                className={`w-full flex gap-3 items-center px-5 py-3 text-white border-l-[3px] transition-all ${
                  currentSection === item.id
                    ? "bg-[rgba(255,215,0,0.1)] border-[#ffd700] text-[#ffd700]"
                    : "border-transparent hover:bg-[rgba(255,215,0,0.1)] hover:border-[#ffd700] hover:text-[#ffd700]"
                }`}
              >
                <span className="material-icons">{item.icon}</span>
                <span>{item.label}</span>
              </button>
            </li>
          ))}
        </ul>
      </nav>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* Header */}
        <header className="flex justify-between items-center px-4 py-3 bg-[#1a1a1a] border-b border-[rgba(255,215,0,0.2)] flex-shrink-0">
          <div className="flex gap-2 items-center text-[#ffd700] font-bold">
            <button onClick={toggleSidebar} className="material-icons cursor-pointer lg:hidden">
              menu
            </button>
            <span>{sectionTitles[currentSection]}</span>
          </div>
          <div className="flex gap-2">
            {isAdmin && (
              <Link
                href="/admin"
                className="flex gap-2 items-center border-none rounded-lg px-3 py-2 bg-[#ffd700] text-[#222] cursor-pointer font-semibold hover:brightness-95"
              >
                <span className="material-icons text-lg">admin_panel_settings</span>
                <span className="hidden sm:inline">進入後台</span>
              </Link>
            )}
            <button
              onClick={logout}
              className="flex gap-2 items-center border-none rounded-lg px-3 py-2 bg-[#ffd700] text-[#222] cursor-pointer font-semibold hover:brightness-95"
            >
              <span className="material-icons text-lg">logout</span>
              <span className="hidden sm:inline">登出</span>
            </button>
          </div>
        </header>

        {/* Content */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden p-4">
          {currentSection === "dashboard" && (
            <section>
              {/* Announcement Carousel */}
              <div className="relative w-full h-[calc(100vh-280px)] overflow-hidden rounded-2xl mb-5">
                {announcements.length > 0 ? (
                  <>
                    {announcements.map((announcement, idx) => (
                      <div
                        key={announcement.id}
                        className={`absolute w-full h-full transition-opacity duration-700 bg-cover bg-center flex items-end p-8 ${
                          idx === currentSlide ? "opacity-100" : "opacity-0"
                        }`}
                        style={{ backgroundImage: `url('${announcement.image_url}')` }}
                      >
                        <div className="bg-black/20 backdrop-blur-lg p-5 rounded-xl w-full">
                          <div className="text-[1.8rem] font-bold text-[#ffd700] mb-3">{announcement.title}</div>
                          <div className="text-white mb-3 leading-relaxed">
                            {announcement.content.slice(0, 200)}
                            {announcement.content.length > 200 ? "..." : ""}
                          </div>
                          <div className="text-[#b0b0b0]">
                            發布者: {announcement.author} |{" "}
                            {new Date(announcement.created_at).toLocaleDateString("zh-TW")}
                          </div>
                        </div>
                      </div>
                    ))}
                    <div className="absolute bottom-5 left-1/2 -translate-x-1/2 flex gap-2 z-10">
                      {announcements.map((_, idx) => (
                        <div
                          key={idx}
                          onClick={() => setCurrentSlide(idx)}
                          className={`h-3 rounded-full cursor-pointer transition-all ${
                            idx === currentSlide ? "w-8 bg-[#ffd700]" : "w-3 bg-white/50 hover:bg-white/70"
                          }`}
                        />
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="flex items-center justify-center h-full text-[#b0b0b0]">載入中...</div>
                )}
              </div>

              {/* Emergency Actions */}
              <div className="bg-[rgba(45,45,45,0.85)] border border-[rgba(255,215,0,0.25)] rounded-2xl p-4 mt-3">
                <h2 className="flex gap-2 items-center text-[#ffd700] mb-3">
                  <span className="material-icons">emergency</span>
                  <span className="text-[#f44336] font-bold">緊急事件</span>
                </h2>
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { type: "救護車119", note: "醫療緊急狀況", icon: "local_hospital" },
                    { type: "報警110", note: "治安緊急狀況", icon: "report_problem" },
                    { type: "AED", note: "需要AED急救設備", icon: "favorite" },
                    { type: "可疑人員", note: "陌生人員闖入警告", icon: "warning" },
                  ].map((emergency) => (
                    <div
                      key={emergency.type}
                      onClick={() => confirmEmergency(emergency.type, emergency.note)}
                      className="bg-[rgba(45,45,45,0.85)] border-2 border-[#f44336] rounded-xl p-2 text-center cursor-pointer font-bold text-[#f44336] hover:bg-[rgba(244,67,54,0.2)] transition-all"
                    >
                      <div className="material-icons text-[#f44336] text-2xl mb-1">{emergency.icon}</div>
                      <h3 className="text-[#f44336] font-bold text-xs">{emergency.type}</h3>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          {currentSection === "profile" && (
            <div className="bg-[rgba(45,45,45,0.85)] border border-[rgba(255,215,0,0.25)] rounded-2xl p-5">
              <h2 className="flex gap-2 items-center text-[#ffd700] mb-5 text-xl">
                <span className="material-icons">person</span>
                個人資料
              </h2>
              <form onSubmit={handleProfileUpdate} className="space-y-4 max-w-2xl">
                <div>
                  <label className="block text-white mb-2">姓名</label>
                  <input
                    type="text"
                    value={profileForm.name}
                    onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                    className="w-full p-3 rounded-lg bg-white/10 border border-[rgba(255,215,0,0.3)] text-white outline-none focus:border-[#ffd700]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-white mb-2">房號</label>
                  <input
                    type="text"
                    value={profileForm.unit}
                    onChange={(e) => setProfileForm({ ...profileForm, unit: e.target.value })}
                    className="w-full p-3 rounded-lg bg-white/10 border border-[rgba(255,215,0,0.3)] text-white outline-none focus:border-[#ffd700]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-white mb-2">電話</label>
                  <input
                    type="tel"
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                    className="w-full p-3 rounded-lg bg-white/10 border border-[rgba(255,215,0,0.3)] text-white outline-none focus:border-[#ffd700]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-white mb-2">Email</label>
                  <input
                    type="email"
                    value={profileForm.email}
                    onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                    className="w-full p-3 rounded-lg bg-white/10 border border-[rgba(255,215,0,0.3)] text-white outline-none focus:border-[#ffd700]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-white mb-2">新密碼（留空則不修改）</label>
                  <input
                    type="password"
                    value={profileForm.password}
                    onChange={(e) => setProfileForm({ ...profileForm, password: e.target.value })}
                    className="w-full p-3 rounded-lg bg-white/10 border border-[rgba(255,215,0,0.3)] text-white outline-none focus:border-[#ffd700]"
                    placeholder="如需修改密碼請輸入"
                  />
                </div>
                <button
                  type="submit"
                  className="px-6 py-3 bg-[#ffd700] text-[#222] rounded-lg font-bold hover:brightness-90 transition-all"
                >
                  更新資料
                </button>
              </form>
            </div>
          )}

          {currentSection === "packages" && (
            <div className="bg-[rgba(45,45,45,0.85)] border border-[rgba(255,215,0,0.25)] rounded-2xl p-5">
              <h2 className="flex gap-2 items-center text-[#ffd700] mb-5 text-xl">
                <span className="material-icons">inventory_2</span>
                我的包裹
              </h2>
              <div className="space-y-3">
                {packages.length > 0 ? (
                  packages.map((pkg) => (
                    <div
                      key={pkg.id}
                      className="bg-white/5 border border-[rgba(255,215,0,0.2)] rounded-lg p-4 hover:bg-white/8 transition-all"
                    >
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <div className="text-white font-bold">{pkg.courier}</div>
                          <div className="text-[#b0b0b0] text-sm">收件人: {pkg.recipient_name}</div>
                          <div className="text-[#b0b0b0] text-sm">房號: {pkg.recipient_room}</div>
                          {pkg.tracking_number && (
                            <div className="text-[#b0b0b0] text-sm">追蹤號碼: {pkg.tracking_number}</div>
                          )}
                        </div>
                        <div
                          className={`px-3 py-1 rounded-full text-sm font-bold ${
                            pkg.status === "pending" ? "bg-[#ffd700] text-[#222]" : "bg-green-500/20 text-green-400"
                          }`}
                        >
                          {pkg.status === "pending" ? "待領取" : "已領取"}
                        </div>
                      </div>
                      <div className="text-[#b0b0b0] text-sm">
                        到達時間: {new Date(pkg.arrived_at).toLocaleString("zh-TW")}
                        {pkg.picked_up_at && ` | 領取時間: ${new Date(pkg.picked_up_at).toLocaleString("zh-TW")}`}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center text-[#b0b0b0] py-8">目前沒有包裹</div>
                )}
              </div>
            </div>
          )}

          {currentSection === "voting" && (
            <div className="bg-[rgba(45,45,45,0.85)] border border-[rgba(255,215,0,0.25)] rounded-2xl p-5">
              <h2 className="flex gap-2 items-center text-[#ffd700] mb-5 text-xl">
                <span className="material-icons">how_to_vote</span>
                社區投票
              </h2>
              <div className="space-y-4">
                {votes.length > 0 ? (
                  votes.map((vote) => {
                    const optionsArray = Array.isArray(vote.options) ? vote.options : JSON.parse(vote.options || "[]")
                    const hasVoted = votedPolls.has(vote.id)

                    return (
                      <div key={vote.id} className="bg-white/5 border border-[rgba(255,215,0,0.2)] rounded-lg p-5">
                        <div className="flex justify-between items-start mb-3">
                          <div>
                            <h3 className="text-white font-bold text-lg mb-2">{vote.title}</h3>
                            <p className="text-[#b0b0b0] mb-3">{vote.description}</p>
                          </div>
                          <div className="flex gap-2">
                            {hasVoted && (
                              <div className="px-3 py-1 rounded-full bg-green-500/20 text-green-400 text-sm font-bold">
                                已投票
                              </div>
                            )}
                            <div className="px-3 py-1 rounded-full bg-[#ffd700] text-[#222] text-sm font-bold">
                              {vote.status === "active" ? "進行中" : "已結束"}
                            </div>
                          </div>
                        </div>
                        <div className="flex gap-2 flex-wrap mb-3">
                          {optionsArray.map((option: string, idx: number) => (
                            <button
                              key={idx}
                              onClick={() => handleVote(vote.id, idx)}
                              disabled={vote.status !== "active" || hasVoted}
                              className="px-4 py-2 bg-[#ffd700] text-[#222] rounded-lg font-bold hover:brightness-90 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              投給 {option}
                            </button>
                          ))}
                        </div>
                        {hasVoted && <div className="text-green-400 text-sm mb-2">✓ 您已經投過票了，無法再次投票</div>}
                        <div className="text-[#b0b0b0] text-sm">
                          截止日期: {vote.ends_at ? new Date(vote.ends_at).toLocaleDateString("zh-TW") : "無期限"}
                        </div>
                      </div>
                    )
                  })
                ) : (
                  <div className="text-center text-[#b0b0b0] py-8">目前沒有進行中的投票</div>
                )}
              </div>
            </div>
          )}

          {currentSection === "maintenance" && (
            <div className="space-y-4">
              <div className="bg-[rgba(45,45,45,0.85)] border border-[rgba(255,215,0,0.25)] rounded-2xl p-5">
                <h2 className="flex gap-2 items-center text-[#ffd700] mb-5 text-xl">
                  <span className="material-icons">build</span>
                  提交維修申請
                </h2>
                <form onSubmit={handleMaintenanceSubmit} className="space-y-4 max-w-2xl">
                  <div>
                    <label className="block text-white mb-2">維修類型</label>
                    <select
                      value={maintenanceForm.type}
                      onChange={(e) => setMaintenanceForm({ ...maintenanceForm, type: e.target.value })}
                      className="w-full p-3 rounded-lg bg-white/10 border border-[rgba(255,215,0,0.3)] text-white outline-none focus:border-[#ffd700]"
                    >
                      <option value="水電">水電</option>
                      <option value="門窗">門窗</option>
                      <option value="公共設施">公共設施</option>
                      <option value="其他">其他</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-white mb-2">位置</label>
                    <input
                      type="text"
                      value={maintenanceForm.location}
                      onChange={(e) => setMaintenanceForm({ ...maintenanceForm, location: e.target.value })}
                      className="w-full p-3 rounded-lg bg-white/10 border border-[rgba(255,215,0,0.3)] text-white outline-none focus:border-[#ffd700]"
                      placeholder="例如：A棟3樓、中庭"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-white mb-2">問題描述</label>
                    <textarea
                      value={maintenanceForm.description}
                      onChange={(e) => setMaintenanceForm({ ...maintenanceForm, description: e.target.value })}
                      className="w-full p-3 rounded-lg bg-white/10 border border-[rgba(255,215,0,0.3)] text-white outline-none focus:border-[#ffd700] min-h-[100px]"
                      placeholder="請詳細描述問題"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-white mb-2">上傳照片（選填）</label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => setMaintenanceForm({ ...maintenanceForm, image: e.target.files?.[0] || null })}
                      className="w-full p-3 rounded-lg bg-white/10 border border-[rgba(255,215,0,0.3)] text-white outline-none focus:border-[#ffd700]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-6 py-3 bg-[#ffd700] text-[#222] rounded-lg font-bold hover:brightness-90 transition-all"
                  >
                    提交申請
                  </button>
                </form>
              </div>

              <div className="bg-[rgba(45,45,45,0.85)] border border-[rgba(255,215,0,0.25)] rounded-2xl p-5">
                <h2 className="flex gap-2 items-center text-[#ffd700] mb-5 text-xl">
                  <span className="material-icons">list</span>
                  我的維修申請
                </h2>
                <div className="space-y-3">
                  {maintenance.length > 0 ? (
                    maintenance.map((item) => (
                      <div
                        key={item.id}
                        className="bg-white/5 border border-[rgba(255,215,0,0.2)] rounded-lg p-4 hover:bg-white/8 transition-all"
                      >
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <div className="text-white font-bold">{item.equipment || "維修申請"}</div>
                            <div className="text-[#b0b0b0] text-sm">位置: {item.item || "未指定"}</div>
                          </div>
                          <div
                            className={`px-3 py-1 rounded-full text-sm font-bold ${
                              item.status === "open"
                                ? "bg-yellow-500/20 text-yellow-400"
                                : item.status === "progress"
                                  ? "bg-blue-500/20 text-blue-400"
                                  : "bg-green-500/20 text-green-400"
                            }`}
                          >
                            {item.status === "open" ? "待處理" : item.status === "progress" ? "處理中" : "已完成"}
                          </div>
                        </div>
                        {item.description && <div className="text-white mb-2">{item.description}</div>}
                        <div className="text-[#b0b0b0] text-sm">
                          申請時間: {new Date(item.created_at).toLocaleString("zh-TW")}
                        </div>
                        {item.handler && <div className="text-[#b0b0b0] text-sm">處理人員: {item.handler}</div>}
                      </div>
                    ))
                  ) : (
                    <div className="text-center text-[#b0b0b0] py-8">目前沒有維修申請</div>
                  )}
                </div>
              </div>
            </div>
          )}

          {currentSection === "finance" && (
            <div className="bg-[rgba(45,45,45,0.85)] border border-[rgba(255,215,0,0.25)] rounded-2xl p-5">
              <h2 className="flex gap-2 items-center text-[#ffd700] mb-5 text-xl">
                <span className="material-icons">account_balance</span>
                管理費/收支
              </h2>
              <div className="space-y-3">
                {finances.length > 0 ? (
                  finances.map((finance) => (
                    <div
                      key={finance.id}
                      className="bg-white/5 border border-[rgba(255,215,0,0.2)] rounded-lg p-4 hover:bg-white/8 transition-all"
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <div className="flex gap-2 items-center mb-1">
                            <span className="text-white font-bold">房號: {finance.room}</span>
                            <span
                              className={`px-2 py-1 rounded text-xs font-bold ${
                                finance.paid ? "bg-green-500/20 text-green-400" : "bg-red-500/20 text-red-400"
                              }`}
                            >
                              {finance.paid ? "已繳" : "未繳"}
                            </span>
                          </div>
                          {finance.invoice && <div className="text-[#b0b0b0] text-sm">發票: {finance.invoice}</div>}
                          {finance.note && <div className="text-[#b0b0b0] text-sm">{finance.note}</div>}
                          <div className="text-[#b0b0b0] text-sm mt-1">
                            到期日: {new Date(finance.due).toLocaleDateString("zh-TW")}
                          </div>
                        </div>
                        <div className={`text-xl font-bold ${finance.paid ? "text-green-400" : "text-red-400"}`}>
                          ${finance.amount.toLocaleString()}
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center text-[#b0b0b0] py-8">目前沒有財務記錄</div>
                )}
              </div>
            </div>
          )}

          {currentSection === "visitors" && (
            <div className="bg-[rgba(45,45,45,0.85)] border border-[rgba(255,215,0,0.25)] rounded-2xl p-5">
              <h2 className="flex gap-2 items-center text-[#ffd700] mb-5 text-xl">
                <span className="material-icons">how_to_reg</span>
                訪客紀錄
              </h2>
              <div className="space-y-3">
                {visitors.length > 0 ? (
                  visitors.map((visitor) => (
                    <div
                      key={visitor.id}
                      className="bg-white/5 border border-[rgba(255,215,0,0.2)] rounded-lg p-4 hover:bg-white/8 transition-all"
                    >
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <div className="text-white font-bold">{visitor.name}</div>
                          <div className="text-[#b0b0b0] text-sm">拜訪房號: {visitor.room}</div>
                        </div>
                        <div
                          className={`px-3 py-1 rounded-full text-sm font-bold ${
                            visitor.out ? "bg-green-500/20 text-green-400" : "bg-[#ffd700] text-[#222]"
                          }`}
                        >
                          {visitor.out ? "已離開" : "訪客中"}
                        </div>
                      </div>
                      <div className="text-[#b0b0b0] text-sm">
                        進場時間: {new Date(visitor.in).toLocaleString("zh-TW")}
                      </div>
                      {visitor.out && (
                        <div className="text-[#b0b0b0] text-sm">
                          離場時間: {new Date(visitor.out).toLocaleString("zh-TW")}
                        </div>
                      )}
                    </div>
                  ))
                ) : (
                  <div className="text-center text-[#b0b0b0] py-8">目前沒有訪客紀錄</div>
                )}
              </div>
            </div>
          )}

          {currentSection === "meetings" && (
            <div className="bg-[rgba(45,45,45,0.85)] border border-[rgba(255,215,0,0.25)] rounded-2xl p-5">
              <h2 className="flex gap-2 items-center text-[#ffd700] mb-5 text-xl">
                <span className="material-icons">event</span>
                會議/活動
              </h2>
              <div className="space-y-3">
                {meetings.length > 0 ? (
                  meetings.map((meeting) => (
                    <div
                      key={meeting.id}
                      className="bg-white/5 border border-[rgba(255,215,0,0.2)] rounded-lg p-4 hover:bg-white/8 transition-all"
                    >
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <div className="text-white font-bold text-lg">{meeting.topic}</div>
                          {meeting.notes && <div className="text-[#b0b0b0] mt-1">{meeting.notes}</div>}
                        </div>
                        <div className="px-3 py-1 rounded-full bg-[#ffd700] text-[#222] text-sm font-bold">
                          {new Date(meeting.time) > new Date() ? "即將舉行" : "已結束"}
                        </div>
                      </div>
                      <div className="flex gap-4 text-[#b0b0b0] text-sm mt-3">
                        <div className="flex gap-1 items-center">
                          <span className="material-icons text-sm">schedule</span>
                          {new Date(meeting.time).toLocaleString("zh-TW")}
                        </div>
                        <div className="flex gap-1 items-center">
                          <span className="material-icons text-sm">place</span>
                          {meeting.location}
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center text-[#b0b0b0] py-8">目前沒有會議或活動</div>
                )}
              </div>
            </div>
          )}

          {currentSection === "emergencies" && (
            <div className="bg-[rgba(45,45,45,0.85)] border border-[rgba(255,215,0,0.25)] rounded-2xl p-5">
              <h2 className="flex gap-2 items-center text-[#f44336] mb-5 text-xl">
                <span className="material-icons">emergency</span>
                緊急事件
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
                {[
                  { type: "救護車119", note: "醫療緊急狀況", emoji: "🚑" },
                  { type: "報警110", note: "治安緊急狀況", emoji: "🚨" },
                  { type: "AED", note: "需要AED急救設備", emoji: "❤️" },
                  { type: "可疑人員", note: "陌生人員闖入警告", emoji: "⚠️" },
                ].map((emergency) => (
                  <div
                    key={emergency.type}
                    onClick={() => {
                      confirmEmergency(emergency.type, emergency.note)
                      setAiChatOpen(false)
                    }}
                    className="p-4 bg-white/5 border-l-4 border-[#ffd700] rounded-lg cursor-pointer hover:bg-[rgba(255,215,0,0.1)] hover:translate-x-1 transition-all"
                  >
                    {emergency.emoji} {emergency.type}
                  </div>
                ))}
              </div>
              <div className="text-[#b0b0b0] text-sm text-center">點擊上方按鈕可立即通知管理員和相關單位</div>
            </div>
          )}

          {currentSection !== "dashboard" &&
            currentSection !== "profile" &&
            currentSection !== "packages" &&
            currentSection !== "voting" &&
            currentSection !== "maintenance" &&
            currentSection !== "finance" &&
            currentSection !== "visitors" &&
            currentSection !== "meetings" &&
            currentSection !== "emergencies" && (
              <div className="bg-[rgba(45,45,45,0.85)] border border-[rgba(255,215,0,0.25)] rounded-2xl p-5">
                <h2 className="flex gap-2 items-center text-[#ffd700] mb-3 text-xl">
                  <span className="material-icons">{navItems.find((item) => item.id === currentSection)?.icon}</span>
                  {sectionTitles[currentSection]}
                </h2>
                <div className="text-[#b0b0b0]">此功能尚未實作</div>
              </div>
            )}
        </div>
      </main>

      {/* AI Chat Button */}
      <div
        onClick={() => setAiChatOpen(true)}
        className="fixed bottom-8 right-8 w-[70px] h-[70px] rounded-2xl bg-[#FFD93D] border-[3px] border-[#222] cursor-pointer flex items-center justify-center shadow-[0_4px_20px_rgba(0,0,0,0.4)] hover:scale-110 hover:shadow-[0_6px_30px_rgba(255,217,61,0.6)] transition-all z-[1000]"
      >
        <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-10 h-10">
          <rect x="7" y="5" width="10" height="12" rx="2" fill="#222" />
          <circle cx="10" cy="9" r="1.5" fill="#FFD93D" />
          <circle cx="14" cy="9" r="1.5" fill="#FFD93D" />
          <rect x="9" y="12" width="6" height="1.5" rx="0.75" fill="#FFD93D" />
          <rect x="5" y="9" width="2" height="4" rx="1" fill="#222" />
          <rect x="17" y="9" width="2" height="4" rx="1" fill="#222" />
          <circle cx="12" cy="4" r="1.5" fill="#222" />
          <rect x="8" y="17" width="2" height="3" rx="1" fill="#222" />
          <rect x="14" y="17" width="2" height="3" rx="1" fill="#222" />
        </svg>
      </div>

      {/* AI Chat Modal */}
      {aiChatOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-[1001]">
          <div className="bg-[#2d2d2d] border-2 border-[#ffd700] rounded-3xl w-[90%] max-w-[600px] max-h-[80vh] flex flex-col shadow-[0_10px_50px_rgba(0,0,0,0.5)]">
            {/* Header */}
            <div className="flex justify-between items-center p-5 border-b-2 border-[rgba(255,215,0,0.3)]">
              <div className="text-xl font-bold text-[#ffd700] flex items-center gap-3">
                <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-8 h-8">
                  <rect x="7" y="5" width="10" height="12" rx="2" fill="#222" />
                  <circle cx="10" cy="9" r="1.5" fill="#FFD93D" />
                  <circle cx="14" cy="9" r="1.5" fill="#FFD93D" />
                  <rect x="9" y="12" width="6" height="1.5" rx="0.75" fill="#FFD93D" />
                  <rect x="5" y="9" width="2" height="4" rx="1" fill="#222" />
                  <rect x="17" y="9" width="2" height="4" rx="1" fill="#222" />
                  <circle cx="12" cy="4" r="1.5" fill="#222" />
                  <rect x="8" y="17" width="2" height="3" rx="1" fill="#222" />
                  <rect x="14" y="17" width="2" height="3" rx="1" fill="#222" />
                </svg>
                AI 客服（社區功能快捷）
              </div>
              <button
                onClick={() => setAiChatOpen(false)}
                className="w-9 h-9 rounded-full bg-transparent border-2 border-[#ffd700] text-white cursor-pointer flex items-center justify-center hover:bg-[#ffd700] hover:text-[#222] transition-all"
              >
                ✕
              </button>
            </div>

            {/* Tabs */}
            <div className="flex gap-0 border-b-2 border-[rgba(255,215,0,0.2)] bg-black/20">
              {[
                { id: "functions", label: "常用功能" },
                { id: "resident", label: "住戶服務" },
                { id: "emergency", label: "緊急服務" },
              ].map((tab) => (
                <div
                  key={tab.id}
                  onClick={() => setAiTab(tab.id)}
                  className={`flex-1 py-4 text-center cursor-pointer border-b-[3px] transition-all font-semibold ${
                    aiTab === tab.id
                      ? "text-[#ffd700] border-[#ffd700] bg-[rgba(255,215,0,0.05)]"
                      : "text-[#b0b0b0] border-transparent hover:bg-[rgba(255,215,0,0.08)]"
                  }`}
                >
                  {tab.label}
                </div>
              ))}
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-5">
              {aiTab === "functions" && (
                <div className="flex flex-col gap-3">
                  {[
                    { label: "📢 投票", section: "voting" },
                    { label: "🔧 維修 / 客服", section: "maintenance" },
                    { label: "💰 帳務 / 收費", section: "finance" },
                    { label: "👤 住戶 / 人員", section: "profile" },
                    { label: "📦 訪客 / 包裹", section: "packages" },
                  ].map((item) => (
                    <div
                      key={item.section}
                      onClick={() => {
                        setAiChatOpen(false)
                        switchSection(item.section)
                      }}
                      className="p-4 bg-white/5 border-l-4 border-[#ffd700] rounded-lg cursor-pointer hover:bg-[rgba(255,215,0,0.1)] hover:translate-x-1 transition-all"
                    >
                      {item.label}
                    </div>
                  ))}
                </div>
              )}

              {aiTab === "resident" && (
                <div className="flex flex-col gap-3 min-h-[300px]">
                  {aiMessages.map((msg, idx) => (
                    <div
                      key={idx}
                      className={`py-3 px-4 rounded-xl max-w-[80%] break-words ${
                        msg.type === "user"
                          ? "bg-[#ffd700] text-[#222] self-end ml-auto"
                          : "bg-white/8 text-white self-start"
                      }`}
                    >
                      {msg.text}
                    </div>
                  ))}
                  <div className="text-[#b0b0b0] text-center py-5 text-sm">
                    提示：您可以詢問關於公告、維修、繳費、包裹等問題
                  </div>
                </div>
              )}

              {aiTab === "emergency" && (
                <div className="flex flex-col gap-3">
                  {[
                    { type: "救護車119", note: "醫療緊急狀況", emoji: "🚑" },
                    { type: "報警110", note: "治安緊急狀況", emoji: "🚨" },
                    { type: "AED", note: "需要AED急救設備", emoji: "❤️" },
                    { type: "可疑人員", note: "陌生人員闖入警告", emoji: "⚠️" },
                  ].map((emergency) => (
                    <div
                      key={emergency.type}
                      onClick={() => {
                        confirmEmergency(emergency.type, emergency.note)
                        setAiChatOpen(false)
                      }}
                      className="p-4 bg-white/5 border-l-4 border-[#ffd700] rounded-lg cursor-pointer hover:bg-[rgba(255,215,0,0.1)] hover:translate-x-1 transition-all"
                    >
                      {emergency.emoji} {emergency.type}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Input Area (only for resident tab) */}
            {aiTab === "resident" && (
              <div className="flex gap-3 p-4 border-t-2 border-[rgba(255,215,0,0.2)] bg-black/20">
                <input
                  type="text"
                  value={aiInput}
                  onChange={(e) => setAiInput(e.target.value)}
                  onKeyPress={(e) => e.key === "Enter" && sendAIMessage()}
                  placeholder="請輸入您的問題..."
                  className="flex-1 py-3 px-4 rounded-xl border border-[rgba(255,215,0,0.3)] bg-white/6 text-white outline-none focus:border-[#ffd700] focus:bg-white/8"
                />
                <button
                  onClick={sendAIMessage}
                  className="py-3 px-5 bg-[#ffd700] text-[#222] border-none rounded-xl font-bold cursor-pointer hover:brightness-90 transition-all"
                >
                  ▶
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
