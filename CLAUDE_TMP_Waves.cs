using System; using System.IO; using System.Linq; using System.Text; using UnityEditor; using UnityEditor.SceneManagement; using UnityEngine; using UnityEngine.SceneManagement;
[InitializeOnLoad] static class CLAUDE_TMP_Waves
{
    static string T(string n) => Path.Combine(Path.GetTempPath(), n);
    static double next;
    static CLAUDE_TMP_Waves() { EditorApplication.update += Tick; }
    static void Tick()
    {
        if (EditorApplication.timeSinceStartup < next) return; next = EditorApplication.timeSinceStartup + 2;
        if (EditorApplication.isCompiling || EditorApplication.isUpdating || EditorApplication.isPlayingOrWillChangePlaymode || !File.Exists(T("claude_go.txt"))) return;
        File.Delete(T("claude_go.txt")); var L = new StringBuilder();
        try { Run(L); } catch (Exception e) { L.AppendLine("FAIL " + e); }
        File.WriteAllText(T("claude_waves.txt"), L.ToString());
    }
    static void Run(StringBuilder L)
    {
        const string P = "Assets/_Game/MY_Core/MY_Scenes/HAGGAI_STUFF/Escape_NEW_To_Mars_1_The_Last_City 1.unity";
        var s = SceneManager.GetActiveScene(); L.AppendLine("active " + s.path + " dirty " + s.isDirty + " scenes " + SceneManager.sceneCount);
        if (s.path != P) { for (int i = 0; i < SceneManager.sceneCount; i++) if (SceneManager.GetSceneAt(i).isDirty) { L.AppendLine("STOP other scene has unsaved changes"); return; } s = EditorSceneManager.OpenScene(P, OpenSceneMode.Single); }
        foreach (var r in s.GetRootGameObjects()) foreach (var m in r.GetComponentsInChildren<MonoBehaviour>(true)) { if (m == null || m.GetType().Name != "ParallaxController") continue; var o = new SerializedObject(m); var v = o.FindProperty("worldScrollVelocity"); if (v == null) { L.AppendLine("no velocity"); continue; } var x = v.FindPropertyRelative("x"); L.AppendLine("scroll " + x.floatValue + " -> -1.5"); x.floatValue = -1.5f; o.ApplyModifiedProperties(); }
        EditorSceneManager.MarkSceneDirty(s); L.AppendLine("saved " + EditorSceneManager.SaveScene(s)); 
        bool ok = MY_ReverseWaveAuthoringWindow.TryApplyJsonAddToStageLines(T("last_city_waves.json"), out string msg); L.AppendLine("APPLY " + ok + "\n" + msg);
        var w = s.GetRootGameObjects().SelectMany(r => r.GetComponentsInChildren<WavesManager>(true)).First(); var so = new SerializedObject(w); 
        L.AppendLine("saved2 " + EditorSceneManager.SaveScene(s) + " dirty " + s.isDirty);
    }
}
