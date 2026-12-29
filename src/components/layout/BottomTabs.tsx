import { Link, useLocation } from 'react-router-dom'
import { activeTab, BOTTOM_TABS } from '../../lib/navLinks'
import { Icon } from '../shell/Icon'

/** แถบเมนูล่างของจอเล็กกว่า 1080px */
export function BottomTabs() {
  const current = activeTab(useLocation().pathname)
  return (
    <nav className="sh sh-tabs" aria-label="เมนูล่าง">
      {BOTTOM_TABS.map(tab => (
        <Link key={tab.to} to={tab.to} aria-current={tab.to === current ? 'page' : undefined}><Icon name={tab.icon} />{tab.label}</Link>
      ))}
    </nav>
  )
}
