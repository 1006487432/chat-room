import { useMemo, useState, useEffect } from 'react';
import { useChatStore } from '../../store';
import { Check, Edit2, ExternalLink, Link2, Plus, Trash2, X, Settings2 } from 'lucide-react';
import { addQuickLinkApi, updateQuickLinkApi, deleteQuickLinkApi, updateGlobalIp } from '../../api';

const normalizePath = (value: string) => {
    const trimmed = value.trim();
    if (!trimmed) {
        return '';
    }

    return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
};

const ensureProtocol = (value: string) => {
    if (/^https?:\/\//i.test(value)) {
        return value;
    }

    return `http://${value}`;
};

const buildUrl = (ip: string, port: string, path: string) => {
    const host = ip.trim();
    const normalizedPath = normalizePath(path);
    return ensureProtocol(`${host}:${port.trim()}${normalizedPath}`);
};

const QuickLinks = () => {
    const { quickLinks, globalIp } = useChatStore();
    const [isAdding, setIsAdding] = useState(false);
    const [isSettingIp, setIsSettingIp] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [name, setName] = useState('');

    const fallbackIp = import.meta.env.VITE_DEFAULT_LOCAL_IP?.trim() ||
        (window.location.hostname === 'localhost' ? '127.0.0.1' : window.location.hostname || '127.0.0.1');
    const effectiveIp = globalIp || fallbackIp;

    const [ip, setIp] = useState(effectiveIp);
    const [port, setPort] = useState('8080');
    const [path, setPath] = useState('');
    const [tempIp, setTempIp] = useState(effectiveIp);

    useEffect(() => {
        if (!isAdding && !editingId) {
            setIp(effectiveIp);
        }
        setTempIp(effectiveIp);
    }, [effectiveIp, isAdding, editingId]);

    const sortedLinks = useMemo(() => [...quickLinks].reverse(), [quickLinks]);

    const getFullUrl = (link: typeof quickLinks[number]) => {
        if (link.useCurrentHost) {
            const normalizedPath = link.path.startsWith('/') ? link.path : `/${link.path}`;
            return `${window.location.protocol}//${window.location.host}${normalizedPath}`;
        }

        return ensureProtocol(link.url || link.path);
    };

    const resetForm = () => {
        setName('');
        setIp(effectiveIp);
        setPort('8080');
        setPath('');
    };

    const parseLinkToForm = (link: typeof quickLinks[number]) => {
        const fullUrl = getFullUrl(link);

        try {
            const parsed = new URL(fullUrl);
            setName(link.name);
            setIp(parsed.hostname || effectiveIp);
            setPort(parsed.port || '80');
            setPath(parsed.pathname === '/' ? '' : parsed.pathname);
        } catch {
            setName(link.name);
            setIp(effectiveIp);
            setPort('8080');
            setPath('');
        }
    };

    const persistLink = async () => {
        if (!ip.trim() || !port.trim()) {
            return;
        }

        const nextLink = {
            name: name.trim() || `${ip.trim()}:${port.trim()}`,
            url: buildUrl(ip, port, path),
            path: normalizePath(path),
            useCurrentHost: false,
        };

        try {
            if (editingId) {
                await updateQuickLinkApi(editingId, nextLink);
                setEditingId(null);
            } else {
                await addQuickLinkApi({
                    id: Date.now().toString(),
                    ...nextLink,
                });
                setIsAdding(false);
            }
            resetForm();
        } catch (error) {
            console.error('Failed to save link', error);
        }
    };

    const saveGlobalIp = async () => {
        if (!tempIp.trim()) return;
        try {
            await updateGlobalIp(tempIp.trim());
            setIsSettingIp(false);
        } catch (error) {
            console.error('Failed to update global IP', error);
        }
    };

    const handleEdit = (link: typeof quickLinks[number]) => {
        setIsAdding(true);
        setEditingId(link.id);
        parseLinkToForm(link);
    };

    const handleCancel = () => {
        setEditingId(null);
        setIsAdding(false);
        resetForm();
    };

    return (
        <div className="mt-6 border-t border-slate-800 pt-4">
            <div className="px-3 mb-2 flex items-center justify-between">
                <div>
                    <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">地址跳转</div>
                    <div className="mt-1 text-[11px] text-slate-500">当前全局 IP: {effectiveIp}</div>
                </div>
                <div className="flex items-center gap-1">
                    <button
                        onClick={() => {
                            if (isSettingIp) {
                                setIsSettingIp(false);
                            } else {
                                setTempIp(effectiveIp);
                                setIsSettingIp(true);
                                setIsAdding(false);
                            }
                        }}
                        className={`p-1 rounded-md transition-colors ${isSettingIp ? 'bg-slate-700 text-white' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}
                        title="设置全局 IP"
                    >
                        <Settings2 size={14} />
                    </button>
                    <button
                        onClick={() => {
                            if (editingId) {
                                handleCancel();
                                return;
                            }
                            setIsAdding((value) => {
                                const next = !value;
                                if (next) setIsSettingIp(false);
                                return next;
                            });
                            if (!isAdding) {
                                resetForm();
                            }
                        }}
                        className={`p-1 rounded-md transition-colors ${isAdding ? 'bg-slate-700 text-white' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}
                        title="添加地址"
                    >
                        {isAdding ? <X size={14} /> : <Plus size={14} />}
                    </button>
                </div>
            </div>

            {isSettingIp && (
                <div className="mx-3 mb-3 rounded-xl border border-slate-700 bg-slate-800/60 p-3 space-y-2.5">
                    <div className="text-xs font-medium text-slate-300">修改全局 IP</div>
                    <input
                        type="text"
                        value={tempIp}
                        onChange={(e) => setTempIp(e.target.value)}
                        placeholder="如 192.168.1.10"
                        className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white placeholder-slate-500"
                    />
                    <div className="flex gap-2">
                        <button
                            onClick={saveGlobalIp}
                            className="flex-1 rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
                            disabled={!tempIp.trim()}
                        >
                            保存
                        </button>
                        <button
                            onClick={() => setIsSettingIp(false)}
                            className="rounded-lg bg-slate-700 px-3 py-2 text-sm text-white transition-colors hover:bg-slate-600"
                        >
                            取消
                        </button>
                    </div>
                </div>
            )}

            {isAdding && (
                <div className="mx-3 mb-3 rounded-xl border border-slate-700 bg-slate-800/60 p-3 space-y-2.5">
                    <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="按钮名称，可留空"
                        className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white placeholder-slate-500"
                    />
                    <input
                        type="text"
                        value={ip}
                        onChange={(e) => setIp(e.target.value)}
                        placeholder="IP 地址，如 192.168.1.10"
                        className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white placeholder-slate-500"
                    />
                    <input
                        type="text"
                        value={port}
                        onChange={(e) => setPort(e.target.value.replace(/[^\d]/g, ''))}
                        placeholder="端口，如 8080"
                        className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white placeholder-slate-500"
                    />
                    <input
                        type="text"
                        value={path}
                        onChange={(e) => setPath(e.target.value)}
                        placeholder="可选路径，如 /admin"
                        className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white placeholder-slate-500"
                    />
                    <div className="rounded-lg bg-slate-900/80 px-3 py-2 text-xs text-slate-400 break-all">
                        {buildUrl(ip || effectiveIp, port || '8080', path)}
                    </div>
                    <div className="flex gap-2">
                        <button
                            onClick={persistLink}
                            className="flex-1 rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
                            disabled={!ip.trim() || !port.trim()}
                        >
                            <span className="inline-flex items-center gap-1">
                                <Check size={14} />
                                {editingId ? '保存修改' : '保存地址'}
                            </span>
                        </button>
                        <button
                            onClick={handleCancel}
                            className="rounded-lg bg-slate-700 px-3 py-2 text-sm text-white transition-colors hover:bg-slate-600"
                        >
                            取消
                        </button>
                    </div>
                </div>
            )}

            <div className="space-y-1 px-1">
                {sortedLinks.map((link) => {
                    const href = getFullUrl(link);

                    return (
                        <div key={link.id} className="group flex items-center gap-1 rounded-lg px-2 py-1.5 transition-all hover:bg-slate-800">
                            <a
                                href={href}
                                target="_blank"
                                rel="noopener noreferrer"
                                title={href}
                                className="flex min-w-0 flex-1 items-center gap-2 text-slate-300 transition-colors hover:text-white"
                            >
                                <Link2 size={14} className="shrink-0 text-slate-500 group-hover:text-blue-400" />
                                <div className="min-w-0 flex-1">
                                    <div className="truncate text-sm font-medium">{link.name}</div>
                                    <div className="truncate text-[11px] text-slate-500">{href}</div>
                                </div>
                                <ExternalLink size={13} className="shrink-0 text-slate-500" />
                            </a>
                            <div className="flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                                <button
                                    onClick={() => handleEdit(link)}
                                    className="rounded p-1 text-slate-400 hover:bg-slate-700 hover:text-white"
                                    title="编辑"
                                >
                                    <Edit2 size={12} />
                                </button>
                                <button
                                    onClick={async () => {
                                        try {
                                            await deleteQuickLinkApi(link.id);
                                        } catch (error) {
                                            console.error('Failed to delete', error);
                                        }
                                    }}
                                    className="rounded p-1 text-slate-400 hover:bg-slate-700 hover:text-red-400"
                                    title="删除"
                                >
                                    <Trash2 size={12} />
                                </button>
                            </div>
                        </div>
                    );
                })}

                {sortedLinks.length === 0 && !isAdding && (
                    <div className="px-3 py-4 text-center">
                        <div className="text-sm text-slate-600">还没有保存的地址</div>
                        <div className="mt-1 text-xs text-slate-500">点击右上角 + 添加 IP 和端口</div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default QuickLinks;
