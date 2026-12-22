using System; using System.IO; using System.Linq; using System.Text; using MY_Varia; using Unity.Mathematics; using Unity.Netcode; using UnityEditor; using UnityEngine; using UnityEngine.Splines;
[InitializeOnLoad] static class CLAUDE_TMP_Bomber
{
    static readonly StringBuilder L = new();
    const string G = "Assets/_Game/", ART = G + "MY_Core/MY_Art/MY_BOMBER/", BOMB = G + "MY_Prefabs/MyShot/Singular/B_BomberBomb.prefab", MLB = G + "MY_Prefabs/My_Preset_Origin/ML_Origin/MLB_BomberBombs.prefab",
        SHIP = G + "MY_Prefabs/EnemyPrefabs/ENEMY_SHIPS/MY_BOMBER_enemy.prefab", PATHP = G + "MY_Splines/06_Special_Paths/SP_RTL_BomberTwoPasses_HighToLow_01.prefab";
    static CLAUDE_TMP_Bomber() { if (!SessionState.GetBool("CLAUDE_BOMBER", false)) EditorApplication.update += Tick; }
    static void Tick()
    {
        if (EditorApplication.isCompiling || EditorApplication.isUpdating || EditorApplication.isPlayingOrWillChangePlaymode) return;
        EditorApplication.update -= Tick; SessionState.SetBool("CLAUDE_BOMBER", true);
        try { Run(); L.AppendLine("OK"); } catch (Exception e) { L.AppendLine("FAIL " + e); }
        File.WriteAllText(Path.Combine(Path.GetTempPath(), "claude_bomber.txt"), L.ToString());
    }
    static void Import(string p, float ppu)
    {
        AssetDatabase.ImportAsset(p); var i = (TextureImporter)AssetImporter.GetAtPath(p);
        i.textureType = TextureImporterType.Sprite; i.spriteImportMode = SpriteImportMode.Single; i.spritePixelsPerUnit = ppu; i.alphaIsTransparency = true; i.mipmapEnabled = false; i.maxTextureSize = 2048; i.textureCompression = TextureImporterCompression.CompressedHQ; i.SaveAndReimport();
    }
    static void Copy(string a, string b) { if (AssetDatabase.LoadMainAssetAtPath(b) == null && !AssetDatabase.CopyAsset(a, b)) throw new Exception("copy " + b); }
    static void Run()
    {
        Import(ART + "MY_BOMBER_SHIP.png", 82f); Import(ART + "MY_BOMBER_BOMB.png", 95f);
        var shipS = AssetDatabase.LoadAssetAtPath<Sprite>(ART + "MY_BOMBER_SHIP.png"); var bombS = AssetDatabase.LoadAssetAtPath<Sprite>(ART + "MY_BOMBER_BOMB.png");
        if (shipS == null || bombS == null) throw new Exception("sprites");
        // bomb
        Copy(G + "MY_Prefabs/MyShot/Singular/B_Gravitational.prefab", BOMB);
        var r = PrefabUtility.LoadPrefabContents(BOMB); r.name = "B_BomberBomb";
        var old = r.GetComponent<MY_ShotGravitational>(); 
        if (!(old is MY_ShotBomb)) { string j = EditorJsonUtility.ToJson(old); UnityEngine.Object.DestroyImmediate(old); var nb = r.AddComponent<MY_ShotBomb>(); L.AppendLine("old " + j.Substring(0, Math.Min(600, j.Length))); }
        var b = r.GetComponent<MY_ShotBomb>(); b.DamagePerHit = 4; b.GravityScale = 1; b.InheritStartRotation = true; b.MyExplosion = "MY_VFX_Explosion_Complex_MissileImpact"; b.CollisionList = new[] { "Enemy", "Obstacle" };
        b.GroundLayers = LayerMask.GetMask("Default", "Terrain"); b.GroundExplosion = AssetDatabase.LoadAssetAtPath<GameObject>(G + "MY_Prefabs/VFX/MY_EXPLOSIONS/Complex/MY_VFX_Explosion_Complex_MissileImpact.prefab"); b.GroundExplosionScale = 2f;
        r.GetComponent<MY_DamagerBody>().DamagePerHit = 4;
        var sr = r.GetComponent<SpriteRenderer>(); sr.sprite = bombS; sr.color = Color.white; sr.drawMode = SpriteDrawMode.Simple; r.GetComponent<CircleCollider2D>().radius = .55f; r.GetComponent<CircleCollider2D>().offset = Vector2.zero;
        foreach (Transform c in r.transform.Cast<Transform>().ToArray()) { L.AppendLine("bomb child " + c.name + " " + string.Join(",", c.GetComponentsInChildren<Component>(true).Select(x => x.GetType().Name))); if (c.GetComponent<TrailRenderer>() == null) UnityEngine.Object.DestroyImmediate(c.gameObject); }
        L.AppendLine("bomb comps " + string.Join(",", r.GetComponents<Component>().Select(x => x.GetType().Name)));
        PrefabUtility.SaveAsPrefabAsset(r, BOMB); PrefabUtility.UnloadPrefabContents(r); var bombP = AssetDatabase.LoadAssetAtPath<GameObject>(BOMB);
        // launcher
        Copy(G + "MY_Prefabs/My_Preset_Origin/ML_Origin/MLB_bombs_gravit.prefab", MLB); r = PrefabUtility.LoadPrefabContents(MLB); r.name = "MLB_BomberBombs";
        var pat = r.GetComponentInChildren<MY_SpreadPattern>(true); pat.autoCenter = false; pat.CenterRotation = 270f; pat.EmitterAmount = 1; pat.SpreadDegrees = 0; pat.AutoCompRadius = false; pat.SpreadRadius = 0;
        var so = new SerializedObject(pat); so.FindProperty("powerUp_missile_picture").objectReferenceValue = bombS; so.ApplyModifiedPropertiesWithoutUndo();
        int n = 0; foreach (var f in r.GetComponentsInChildren<MY_FireBullet>(true)) { f.Shot = bombP; f.ShotSpeed = 1.5f; f.ShotRate = 28; f.PauseRate = 95; f.PauseLength = 55; n++; }
        L.AppendLine("launchers " + n); PrefabUtility.SaveAsPrefabAsset(r, MLB); PrefabUtility.UnloadPrefabContents(r); var mlbP = AssetDatabase.LoadAssetAtPath<GameObject>(MLB);
        L.AppendLine("mlb valid " + WaveDefinition.IsValidMissileLauncherPrefab(mlbP));
        // route
        Copy(G + "MY_Splines/01_Straights_And_Gentle_Waves/SP_RTL_GentleWave_MidToMid_F5S0_01.prefab", PATHP); r = PrefabUtility.LoadPrefabContents(PATHP); r.name = Path.GetFileNameWithoutExtension(PATHP);
        var P = new[] { (38f, 42f), (24, 24), (8, 15), (-14, 14), (-34, 24), (-46, 44), (-20, 56), (20, 58), (44, 48), (34, 26), (16, 9), (-6, 6), (-28, 12), (-50, 34) };
        var sp = new Spline(); foreach (var (x, y) in P) sp.Add(new BezierKnot(new float3(x, y, 0)), TangentMode.AutoSmooth); r.GetComponent<SplineContainer>().Spline = sp;
        L.AppendLine("route length " + sp.GetLength()); PrefabUtility.SaveAsPrefabAsset(r, PATHP); PrefabUtility.UnloadPrefabContents(r);
        // ship
        Copy(G + "MY_Prefabs/EnemyPrefabs/ENEMY_SHIPS/FIRE_BIRD_enemy.prefab", SHIP); r = PrefabUtility.LoadPrefabContents(SHIP); r.name = "MY_BOMBER_enemy"; r.transform.localPosition = Vector3.zero;
        foreach (var a in r.GetComponents<Animator>()) UnityEngine.Object.DestroyImmediate(a);
        sr = r.GetComponent<SpriteRenderer>(); sr.sprite = shipS; sr.color = Color.white; sr.drawMode = SpriteDrawMode.Simple;
        var pc = r.GetComponent<PolygonCollider2D>(); pc.pathCount = 1; Vector2 U(float x, float y) => new Vector2((x - 984) / 82f, (376 - (y - 24)) / 82f); pc.offset = Vector2.zero;
        pc.SetPath(0, new[] { U(98, 455), U(290, 335), (U(620, 262)), U(700, 188), U(800, 138), U(1350, 150), U(1360, 245), U(1450, 245), U(1700, 65), U(1845, 72), U(1745, 285), U(1900, 280), U(1900, 620), U(1740, 600), U(1640, 645), U(1170, 710), U(530, 710), U(330, 610), U(110, 510) });
        var hp = r.GetComponent<MY_ShotCollisionDamage>(); var hs = new SerializedObject(hp); foreach (var k in new[] { "HP", "max_HP" }) { var q = hs.FindProperty(k); if (q == null) L.AppendLine("no " + k); else if (q.propertyType == SerializedPropertyType.Float) q.floatValue = 60; else q.intValue = 60; }
        hs.FindProperty("FinalExplodeFactor").floatValue = 4f; hs.ApplyModifiedPropertiesWithoutUndo();
        var ds = new SerializedObject(r.GetComponent<Enemy_data_info>()); ds.FindProperty("pnts").intValue = 300; ds.ApplyModifiedPropertiesWithoutUndo();
        var gun = r.transform.Find("Gun"); if (gun == null) { gun = new GameObject("Gun").transform; gun.gameObject.layer = r.layer; gun.SetParent(r.transform, false); } gun.localPosition = U(845, 700);
        var bay = r.GetComponent<MY_BomberBay>(); if (bay == null) bay = r.AddComponent<MY_BomberBay>(); var bs = new SerializedObject(bay); bs.FindProperty("bombLauncher").objectReferenceValue = mlbP; bs.ApplyModifiedPropertiesWithoutUndo();
        r.GetComponent<SplineAnimate>().Container = null;
        PrefabUtility.SaveAsPrefabAsset(r, SHIP); PrefabUtility.UnloadPrefabContents(r); var shipP = AssetDatabase.LoadAssetAtPath<GameObject>(SHIP);
        // bank and network list
        var list = AssetDatabase.LoadAssetAtPath<NetworkPrefabsList>(G + "MY_Core/MY_Managers/NetworkPrefabs-47830.asset"); if (!list.Contains(shipP)) list.Add(new NetworkPrefab { Prefab = shipP }); EditorUtility.SetDirty(list);
        var bank = AssetDatabase.LoadAssetAtPath<GameObject>(G + "MY_Core/MY_Managers/NetworkObjectPool_BANK.prefab"); bool done = false;
        foreach (var m in bank.GetComponentsInChildren<MonoBehaviour>(true)) { var ms = new SerializedObject(m); var arr = ms.FindProperty("EnemiesPooledPrefabsList"); if (arr == null) continue; bool has = false; for (int i = 0; i < arr.arraySize; i++) has |= arr.GetArrayElementAtIndex(i).FindPropertyRelative("Prefab").objectReferenceValue == shipP;
            if (!has) { arr.InsertArrayElementAtIndex(arr.arraySize); var e = arr.GetArrayElementAtIndex(arr.arraySize - 1); e.FindPropertyRelative("Prefab").objectReferenceValue = shipP; e.FindPropertyRelative("PrewarmCount").intValue = 2; ms.ApplyModifiedPropertiesWithoutUndo(); EditorUtility.SetDirty(m); PrefabUtility.SavePrefabAsset(bank); } done = true; L.AppendLine("bank entries " + arr.arraySize); }
        if (!done) throw new Exception("bank list not found");
        foreach (var o in new UnityEngine.Object[] { list }) AssetDatabase.SaveAssetIfDirty(o);
        var no = new SerializedObject(shipP.GetComponent<NetworkObject>()).FindProperty("GlobalObjectIdHash"); L.AppendLine("hash " + no.longValue + " duplicates " + list.PrefabList.Count(x => x.Prefab != null && x.Prefab != shipP && new SerializedObject(x.Prefab.GetComponent<NetworkObject>()).FindProperty("GlobalObjectIdHash").longValue == no.longValue));
        // picture
        var tex = AssetPreview.GetAssetPreview(shipP); L.AppendLine("ship comps " + string.Join(",", shipP.GetComponents<Component>().Select(x => x == null ? "MISSING" : x.GetType().Name)) + " size " + shipS.bounds.size);
    }
}
