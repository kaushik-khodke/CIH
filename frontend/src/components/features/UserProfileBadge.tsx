import { useAuth } from '@/hooks/useAuth'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { LogOut } from 'lucide-react'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

export function UserProfileBadge() {
    const { user, role, signOut } = useAuth()

    if (!user) return null

    const displayName = user.email ? user.email.split('@')[0] : 'User'
    const roleLabel = role === 'doctor' ? 'Doctor' : role === 'patient' ? 'Patient' : 'User'

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-3 rounded-2xl border bg-card hover:bg-accent transition-all p-1.5 pr-4 group">
                    <Avatar className="h-9 w-9 ring-2 ring-background shadow-sm">
                        <AvatarFallback className="text-xs font-bold bg-primary/10 text-primary">
                            {displayName.slice(0, 2).toUpperCase()}
                        </AvatarFallback>
                    </Avatar>
                    <div className="hidden sm:block text-left">
                        <div className="text-sm font-semibold leading-none group-hover:text-primary transition-colors">
                            {displayName}
                        </div>
                        <div className="text-[10px] text-muted-foreground uppercase tracking-wider font-medium mt-1">
                            {roleLabel}
                        </div>
                    </div>
                </button>
            </DropdownMenuTrigger>

            <DropdownMenuContent align="end" className="w-56 p-2 rounded-2xl solid-card">
                <DropdownMenuLabel className="p-2">
                    <div className="text-sm font-semibold">{displayName}</div>
                    <div className="text-xs text-muted-foreground truncate font-normal opacity-80">
                        {user.email}
                    </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator className="my-1" />
                <DropdownMenuItem
                    onClick={() => signOut()}
                    className="text-destructive rounded-lg cursor-pointer py-2.5 focus:bg-destructive/10"
                >
                    <LogOut className="mr-2 h-4 w-4" /> Logout
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    )
}
