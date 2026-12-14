import Foundation
import Capacitor

// KzCloud（docs/176 §4）：iCloud の鍵と値（NSUbiquitousKeyValueStore）の 1 つの鍵 kz.cloud.v1 に、保存全部の文字を置く。
//   get()       → { value: String? }   雲の今の値
//   set(value)  → {}                   書いて synchronize。1 MB を越える時は書かずに失敗を返す
//   clear()     → {}                   雲の値を消す（設定の「iCloud の保存を消す」）
//   available() → { ok: Bool }         iCloud に入っているか（ubiquityIdentityToken が nil でない）
//   出来事 changed → { reason: "server" | "initial" | "quota" | "account" }   外から変わった時（didChangeExternallyNotification）
//   権限：com.apple.developer.ubiquity-kvstore-identifier（App/App.entitlements）。無いと値は端末の中に留まり、同期されない
@objc(KzCloudPlugin)
public class KzCloudPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "KzCloudPlugin"
    public let jsName = "KzCloud"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "get", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "set", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "available", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "clear", returnType: CAPPluginReturnPromise)
    ]
    private let key = "kz.cloud.v1"
    private let maxBytes = 1_000_000   // 値の合計 1 MB の上限（Apple）。鍵は 1 つなので、この 1 つで測る
    private var store: NSUbiquitousKeyValueStore { NSUbiquitousKeyValueStore.default }

    override public func load() {
        NotificationCenter.default.addObserver(self, selector: #selector(changed(_:)),
                                               name: NSUbiquitousKeyValueStore.didChangeExternallyNotification, object: store)
        store.synchronize()   // 起動の時に一度、雲の今の値を取りに行く（届くのは後の通知）
    }

    deinit { NotificationCenter.default.removeObserver(self) }

    @objc func get(_ call: CAPPluginCall) {
        if let v = store.string(forKey: key) { call.resolve(["value": v]) } else { call.resolve([:]) }
    }

    @objc func set(_ call: CAPPluginCall) {
        guard let v = call.getString("value") else { call.reject("value が無い"); return }
        if v.utf8.count > maxBytes { call.reject("大きすぎる（\(v.utf8.count) バイト）", "QUOTA"); return }
        store.set(v, forKey: key)
        store.synchronize()
        call.resolve()
    }

    @objc func clear(_ call: CAPPluginCall) {
        store.removeObject(forKey: key)
        store.synchronize()
        call.resolve()
    }

    @objc func available(_ call: CAPPluginCall) {
        call.resolve(["ok": FileManager.default.ubiquityIdentityToken != nil])
    }

    @objc private func changed(_ note: Notification) {
        let r = (note.userInfo?[NSUbiquitousKeyValueStoreChangeReasonKey] as? NSNumber)?.intValue ?? -1
        let reason: String
        switch r {
        case NSUbiquitousKeyValueStoreServerChange: reason = "server"
        case NSUbiquitousKeyValueStoreInitialSyncChange: reason = "initial"
        case NSUbiquitousKeyValueStoreQuotaViolationChange: reason = "quota"
        case NSUbiquitousKeyValueStoreAccountChange: reason = "account"
        default: reason = "other"
        }
        let keys = (note.userInfo?[NSUbiquitousKeyValueStoreChangedKeysKey] as? [String]) ?? []
        if reason != "account" && !keys.isEmpty && !keys.contains(key) { return }   // ほかの鍵だけの変化は知らせない
        notifyListeners("changed", data: ["reason": reason])
    }
}
