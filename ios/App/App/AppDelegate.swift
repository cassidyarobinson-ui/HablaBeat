import AVFoundation
import UIKit
import Capacitor

@UIApplicationMain
class AppDelegate: UIResponder, UIApplicationDelegate {

    var window: UIWindow?

    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        // Override point for customization after application launch.
        return true
    }

    func applicationWillResignActive(_ application: UIApplication) {
        // Sent when the application is about to move from active to inactive state. This can occur for certain types of temporary interruptions (such as an incoming phone call or SMS message) or when the user quits the application and it begins the transition to the background state.
        // Use this method to pause ongoing tasks, disable timers, and invalidate graphics rendering callbacks. Games should use this method to pause the game.
    }

    func applicationDidEnterBackground(_ application: UIApplication) {
        // Use this method to release shared resources, save user data, invalidate timers, and store enough application state information to restore your application to its current state in case it is terminated later.
        // If your application supports background execution, this method is called instead of applicationWillTerminate: when the user quits.
    }

    func applicationWillEnterForeground(_ application: UIApplication) {
        // Called as part of the transition from the background to the active state; here you can undo many of the changes made on entering the background.
    }

    func applicationDidBecomeActive(_ application: UIApplication) {
        // Restart any tasks that were paused (or not yet started) while the application was inactive. If the application was previously in the background, optionally refresh the user interface.
    }

    func applicationWillTerminate(_ application: UIApplication) {
        // Called when the application is about to terminate. Save data if appropriate. See also applicationDidEnterBackground:.
    }

    func application(_ app: UIApplication, open url: URL, options: [UIApplication.OpenURLOptionsKey: Any] = [:]) -> Bool {
        // Called when the app was launched with a url. Feel free to add additional processing here,
        // but if you want the App API to support tracking app url opens, make sure to keep this call
        return ApplicationDelegateProxy.shared.application(app, open: url, options: options)
    }

    func application(_ application: UIApplication, continue userActivity: NSUserActivity, restorationHandler: @escaping ([UIUserActivityRestoring]?) -> Void) -> Bool {
        // Called when the app was launched with an activity, including Universal Links.
        // Feel free to add additional processing here, but if you want the App API to support
        // tracking app url opens, make sure to keep this call
        return ApplicationDelegateProxy.shared.application(application, continue: userActivity, restorationHandler: restorationHandler)
    }

}

/// The app's screen, with the app's own voice added to it.
class MainViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(SpeakPlugin())
        #if targetEnvironment(simulator)
        // The test build says a word, so the build can check that the voice works.
        voiceNote("added")
        testVoice(after: 0)
        #endif
    }

    #if targetEnvironment(simulator)
    /// Waits for the page to open, then says a word through it, the way a flashcard does.
    private func testVoice(after seconds: Int) {
        guard seconds < 90 else { return voiceNote("the page never opened: \(bridge?.webView?.url?.absoluteString ?? "no address")") }
        DispatchQueue.main.asyncAfter(deadline: .now() + 3) { [weak self] in
            self?.bridge?.webView?.evaluateJavaScript("!!window.Capacitor && document.body.innerText.length > 40") { ready, _ in
                guard ready as? Bool == true else { self?.testVoice(after: seconds + 3); return }
                voiceNote("page open after \(seconds + 3)s")
                self?.bridge?.webView?.callAsyncJavaScript("await Capacitor.nativePromise('Speak', 'speak', { text: 'hola', rate: 0.85 }); return 'ok'", in: nil, in: .page) { voiceNote("asked: \($0)") }
            }
        }
    }
    #endif
}

#if targetEnvironment(simulator)
/// Leaves a line in the app's Documents folder for the build to read.
private func voiceNote(_ line: String) {
    let file = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0].appendingPathComponent("voice.txt")
    let old = (try? String(contentsOf: file, encoding: .utf8)) ?? ""
    try? (old + line + "\n").write(to: file, atomically: true, encoding: .utf8)
}
#endif

/// Reads Spanish words aloud. Uses the same kind of sound as the songs, so it plays when the phone is on silent.
@objc(SpeakPlugin)
class SpeakPlugin: CAPPlugin, CAPBridgedPlugin, AVSpeechSynthesizerDelegate {
    let identifier = "SpeakPlugin"
    let jsName = "Speak"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "speak", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "stop", returnType: CAPPluginReturnPromise)
    ]
    private lazy var synthesizer: AVSpeechSynthesizer = {
        let s = AVSpeechSynthesizer()
        s.delegate = self
        return s
    }()

    /// The same woman's voice every time, Mexican Spanish first. Apple's cartoonish voices and men are left for last.
    private static func voice() -> AVSpeechSynthesisVoice? {
        let odd = ["Eddy", "Flo", "Grandma", "Grandpa", "Reed", "Rocko", "Sandy", "Shelley"]
        let places = ["es-MX", "es-US", "es-ES"]
        let women = AVSpeechSynthesisVoice.speechVoices().filter { v in
            v.language.hasPrefix("es") && v.gender == .female && !odd.contains { v.name.hasPrefix($0) }
        }
        let best = women.min { a, b in
            let pa = places.firstIndex(of: a.language) ?? places.count, pb = places.firstIndex(of: b.language) ?? places.count
            return pa != pb ? pa < pb : a.quality.rawValue > b.quality.rawValue
        }
        return best ?? places.lazy.compactMap { AVSpeechSynthesisVoice(language: $0) }.first
    }

    @objc func speak(_ call: CAPPluginCall) {
        let text = call.getString("text") ?? ""
        let rate = call.getFloat("rate") ?? 1
        DispatchQueue.main.async {
            guard let voice = Self.voice() else {
                #if targetEnvironment(simulator)
                voiceNote("voices: " + Set(AVSpeechSynthesisVoice.speechVoices().map { $0.language }).sorted().joined(separator: " "))
                #endif
                call.reject("No Spanish voice")
                return
            }
            let session = AVAudioSession.sharedInstance()
            try? session.setCategory(.playback, mode: .default, options: [.mixWithOthers])
            try? session.setActive(true)
            self.synthesizer.stopSpeaking(at: .immediate)
            let word = AVSpeechUtterance(string: text)
            word.voice = voice
            word.rate = AVSpeechUtteranceDefaultSpeechRate * rate
            self.synthesizer.speak(word)
            call.resolve()
        }
    }

    @objc func stop(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            self.synthesizer.stopSpeaking(at: .immediate)
            call.resolve()
        }
    }

    func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didFinish utterance: AVSpeechUtterance) {
        #if targetEnvironment(simulator)
        voiceNote("said \(utterance.speechString) with \(utterance.voice?.language ?? "no voice")")
        #endif
    }
}
